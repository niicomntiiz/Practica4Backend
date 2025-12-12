import { getDB } from "../db/db";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";

export const createUser = async (username: string, email: string, password: string) => {
  const db = getDB();
  const hashedPassword = await bcrypt.hash(password, 10);
  
  const result = await db.collection("users").insertOne({
    username,
    email,
    password: hashedPassword,
    createdAt: new Date()
  });

  return result.insertedId;
};

export const validateUser = async (email: string, password: string) => {
  const db = getDB();
  const user = await db.collection("users").findOne({ email });
  
  if (!user) return null;
  
  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) return null;

  return user;
};

export const getUserById = async (id: string) => {
    const db = getDB();
    return await db.collection("users").findOne({ _id: new ObjectId(id) });
}