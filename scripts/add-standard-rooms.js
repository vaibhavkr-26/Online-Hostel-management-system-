require("dotenv").config();
const { connectDB } = require("../config/database");
require("../models");

const { Room } = require("../models");

const BLOCKS = ["A", "B", "C", "D"];
const FLOORS = [1, 2, 3];
const ROOMS_PER_FLOOR = 10;

const FULL_AMENITIES = ["ac", "wifi", "attachedBath", "geyser"];

async function addStandardRooms() {
  await connectDB();

  const targetRooms = [];
  for (const block of BLOCKS) {
    for (const floor of FLOORS) {
      for (let i = 1; i <= ROOMS_PER_FLOOR; i += 1) {
        const roomNumber = `${block}${floor}${String(i).padStart(2, "0")}`;
        targetRooms.push({
          room_number: roomNumber,
          block,
          floor,
          type: "double",
          capacity: 2,
          status: "available",
          monthly_rent: 10000,
          amenities: FULL_AMENITIES,
        });
      }
    }
  }

  const roomNumbers = targetRooms.map((room) => room.room_number);
  const existing = await Room.find({ room_number: { $in: roomNumbers } }).select("room_number").lean();
  const existingSet = new Set(existing.map((room) => room.room_number));

  const toInsert = targetRooms
    .filter((room) => !existingSet.has(room.room_number))
    .map((room) => ({ ...room, current_occupancy: 0 }));

  if (toInsert.length === 0) {
    console.log("No new rooms to add. All standard rooms already exist.");
    process.exit(0);
  }

  await Room.insertMany(toInsert, { ordered: false });
  console.log(`Added ${toInsert.length} rooms successfully.`);
  process.exit(0);
}

addStandardRooms().catch((error) => {
  console.error("Failed to add rooms:", error.message);
  process.exit(1);
});

