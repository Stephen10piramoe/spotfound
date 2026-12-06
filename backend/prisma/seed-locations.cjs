require("dotenv/config");

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const { PrismaClient } = require("../dist/generated/prisma/client.js");
const { PrismaMariaDb } = require("@prisma/adapter-mariadb");

async function main() {
    if (!process.env.DATABASE_URL) {
        throw new Error("DATABASE_URL is not configured.");
    }

    const connection = new URL(process.env.DATABASE_URL);

    if (connection.protocol !== "mysql:") {
        throw new Error("DATABASE_URL must use the mysql protocol.");
    }

    const adapter = new PrismaMariaDb({
        host: connection.hostname,
        port: Number(connection.port || 3306),
        user: decodeURIComponent(connection.username),
        password: decodeURIComponent(connection.password),
        database: connection.pathname.replace(/^\//, ""),
        connectionLimit: 5,
    });

    const prisma = new PrismaClient({ adapter });

    try {
        const dataPath = path.join(
            __dirname,
            "seed-data",
            "uganda-location-import-review.json"
        );

        if (!fs.existsSync(dataPath)) {
            throw new Error(`Import file not found: ${dataPath}`);
        }

        const records = JSON.parse(fs.readFileSync(dataPath, "utf8"));

        if (!Array.isArray(records) || records.length !== 177) {
            throw new Error(
                `Expected exactly 177 reviewed records; found ${
                    Array.isArray(records) ? records.length : "invalid data"
                }.`
            );
        }

        const requiredFields = [
            "SourceID",
            "Name",
            "LocationType",
            "Region",
            "UBOSCode",
            "ISOCode",
        ];

        for (const [index, record] of records.entries()) {
            for (const field of requiredFields) {
                if (record[field] === undefined || record[field] === null) {
                    throw new Error(
                        `Record ${index + 1} is missing field ${field}.`
                    );
                }
            }
        }

        const sourceIds = records.map((record) => String(record.SourceID));
        const ubosCodes = records.map((record) => String(record.UBOSCode));

        if (new Set(sourceIds).size !== records.length) {
            throw new Error("Duplicate SourceID values found in the import file.");
        }

        if (new Set(ubosCodes).size !== records.length) {
            throw new Error("Duplicate UBOSCode values found in the import file.");
        }

        const validTypes = new Set([
            "DISTRICT",
            "CITY",
            "MUNICIPALITY",
        ]);

        for (const record of records) {
            if (!validTypes.has(record.LocationType)) {
                throw new Error(
                    `Invalid location type for ${record.Name}: ${record.LocationType}`
                );
            }
        }

        const regions = await prisma.location.findMany({
            where: { type: "REGION" },
            select: {
                id: true,
                name: true,
            },
        });

        const regionMap = new Map(
            regions.map((region) => [region.name.toLowerCase(), region])
        );

        const requiredRegions = [
            "Central",
            "Eastern",
            "Northern",
            "Western",
        ];

        for (const regionName of requiredRegions) {
            if (!regionMap.has(regionName.toLowerCase())) {
                throw new Error(`Required parent region is missing: ${regionName}`);
            }
        }

        const prepared = records.map((record) => {
            const region = regionMap.get(String(record.Region).toLowerCase());

            if (!region) {
                throw new Error(
                    `Unknown parent region "${record.Region}" for ${record.Name}.`
                );
            }

            return {
                name: String(record.Name).trim(),
                type: record.LocationType,
                parentId: region.id,
                sourceDatasetId: String(record.SourceID),
                ubosCode: String(record.UBOSCode),
            };
        });

        const existing = await prisma.location.findMany({
            where: {
                OR: [
                    { sourceDatasetId: { in: sourceIds } },
                    { ubosCode: { in: ubosCodes } },
                ],
            },
        });

        const bySourceId = new Map(
            existing
                .filter((item) => item.sourceDatasetId)
                .map((item) => [item.sourceDatasetId, item])
        );

        const byUbosCode = new Map(
            existing
                .filter((item) => item.ubosCode)
                .map((item) => [item.ubosCode, item])
        );

        const toCreate = [];
        let alreadyImported = 0;

        for (const item of prepared) {
            const sourceMatch = bySourceId.get(item.sourceDatasetId);
            const ubosMatch = byUbosCode.get(item.ubosCode);

            if (sourceMatch && ubosMatch && sourceMatch.id !== ubosMatch.id) {
                throw new Error(
                    `Conflicting database records for ${item.name}: source ID and UBOS code belong to different locations.`
                );
            }

            const match = sourceMatch || ubosMatch;

            if (match) {
                const isExactMatch =
                    match.name === item.name &&
                    match.type === item.type &&
                    match.parentId === item.parentId &&
                    match.sourceDatasetId === item.sourceDatasetId &&
                    match.ubosCode === item.ubosCode;

                if (!isExactMatch) {
                    throw new Error(
                        `Existing location conflicts with the import data: ${item.name}. No records have been inserted.`
                    );
                }

                alreadyImported++;
            } else {
                toCreate.push({
                    id: crypto.randomBytes(16).toString("hex").slice(0, 25),
                    ...item,
                });
            }
        }

        console.log("\nUGANDA LOCATION IMPORT CHECK");
        console.log("----------------------------");
        console.log(`Reviewed source records: ${records.length}`);
        console.log(`Existing exact matches: ${alreadyImported}`);
        console.log(`New records to insert: ${toCreate.length}`);

        console.log("\nNEW RECORDS BY TYPE:");

        for (const type of ["DISTRICT", "CITY", "MUNICIPALITY"]) {
            const count = toCreate.filter((item) => item.type === type).length;
            console.log(`${type}: ${count}`);
        }

        console.log("\nNEW RECORDS BY REGION:");

        for (const regionName of requiredRegions) {
            const region = regionMap.get(regionName.toLowerCase());
            const count = toCreate.filter(
                (item) => item.parentId === region.id
            ).length;

            console.log(`${regionName}: ${count}`);
        }

        if (!process.argv.includes("--apply")) {
            console.log("\nDRY RUN ONLY: No database records were changed.");
            console.log("After reviewing this output, use --apply to insert.");
            return;
        }

        if (toCreate.length === 0) {
            console.log("\nNothing to insert. All records are already imported.");
            return;
        }

        const result = await prisma.location.createMany({
            data: toCreate,
        });

        const finalCount = await prisma.location.count({
            where: {
                sourceDatasetId: { in: sourceIds },
            },
        });

        console.log("\nIMPORT COMPLETED");
        console.log("----------------");
        console.log(`Inserted records: ${result.count}`);
        console.log(`Verified imported records: ${finalCount}`);
    } finally {
        await prisma.$disconnect();
    }
}

main().catch((error) => {
    console.error("\nLOCATION IMPORT FAILED:");
    console.error(error.message);
    process.exitCode = 1;
});