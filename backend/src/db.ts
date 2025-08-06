import { MongoClient } from "mongodb";
import { Db, ObjectId } from "mongodb";
import { logger } from "./logger.js";

const uri = process.env.MONGO_URI || "mongodb://mongo:27017";
const DB_NAME = process.env.MONGO_DB || "certificates";
let client = new MongoClient(uri);
let cachedDb: Db;

export const connectDB = async () => {

  if (cachedDb) {
    logger.info("Existing cached connection found!");
    return cachedDb;
  }
  logger.info("Acquiring new DB connection....");
  try {
    // Connect to our MongoDB database hosted on MongoDB Atlas

    client = await MongoClient.connect(uri);

    // Specify which database we want to use
    const db = client.db(DB_NAME);

    cachedDb = db;
    return db;
  } catch (error) {
    logger.error("ERROR aquiring DB Connection!");
    logger.error(error);
    throw error;
  }
};

export async function updateStatus(id: string, status: string, customFields: Record<string, unknown> = {}) {
  try {
    const db = await connectDB();
    const collection = db.collection("certificates");

    logger.debug(`Updating certificate request ${id} status to ${status}`);
    logger.debug(`Custom fields: ${JSON.stringify(customFields)}`);

    const result = await collection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          status,
          ...customFields,
          updatedAt: new Date()
        }
      }
    );
    // if (result.modifiedCount === 0) {
    //   throw new Error("Certificate request not found or status already updated");
    // }
    logger.info(`Certificate request ${id} updated to ${status}`);
  } catch (error) {
    logger.error(`Error updating status: ${(error as Error).message}`);
    throw new Error(`Failed to update status: ${(error as Error).message}`);
  }
}

export async function getRequest(id: string) {
  const db = await connectDB();
  const collection = db.collection("certificates");

  return collection.findOne({ _id: new ObjectId(id) });
}

export async function deleteRequest(id: string) {
  const db = await connectDB();
  const collection = db.collection("certificates");
  logger.info(`Deleting certificate request with ID: ${id}`);


  const result = await collection.deleteOne({ _id: new ObjectId(id) });
  if (result.deletedCount === 0) {
    throw new Error("Certificate request not found");
  }
  logger.info(`Certificate request ${id} deleted successfully`);
}