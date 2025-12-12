import { Db, MongoClient } from "mongodb";
import dotenv from "dotenv";

dotenv.config();

let client: MongoClient;
let dB: Db;
const dbName = "BasePractica4";

export const connectToMongoDB = async () => {
    try{
        const mongoUrl = process.env.MONGO_URL;
        client = new MongoClient(mongoUrl!);
        await client.connect();
        dB = client.db(dbName);
        console.log("Te has conectado a MongoDB");
    }
    catch(err){
        console.log("Error de MongoDB: ", err)
    }
};

export const getDB = ():Db => dB;


export const closeMongoDB = async () => {
    try{
        client && await client.close();
    } catch(err){
        console.log("Error cerrando MongoDB: ", err)
    }
}