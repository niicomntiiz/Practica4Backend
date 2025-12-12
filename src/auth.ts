import jwt from "jsonwebtoken";
import { getUserById } from "./collection/userProjects";
import dotenv from "dotenv";

dotenv.config();

const SECRET = process.env.SECRET || "secreto_vicio";

export const signToken = (userId: string) => {
  return jwt.sign({ userId }, SECRET, { expiresIn: "24h" });
};

export const getUserFromToken = async (token: string) => {
  try {
    const payload = jwt.verify(token, SECRET) as { userId: string };
    
    console.log("3. Token válido. Payload ID:", payload.userId);
    
    return await getUserById(payload.userId);
  } catch (e) {
    // CAMBIO AQUÍ: Añadimos (e as any) para que TypeScript no se queje
    console.log("3. ERROR verificando token:", (e as any).message); 
    return null;
  }
};