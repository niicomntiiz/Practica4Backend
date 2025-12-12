import { ApolloServer } from "apollo-server";
import { connectToMongoDB } from "./db/db";
import { typeDefs } from "./graphql/schema";
import { resolvers } from "./graphql/resolvers";
import { getUserFromToken } from "./auth";

const start = async () => {
  await connectToMongoDB();

  const server = new ApolloServer({
    typeDefs,
    resolvers,
    context: async ({ req }) => {
      // OJO: Node pone las cabeceras en minúscula siempre
      const token = req.headers.authorization || "";
      
      console.log("1. Cabecera recibida:", token); // <--- LOG NUEVO

      // Limpiamos "Bearer " (y por si acaso lo pones en minúscula "bearer ")
      const cleanToken = token.replace(/^Bearer\s+/i, ""); 
      
      console.log("2. Token limpio enviado a auth:", cleanToken); // <--- LOG NUEVO

      const user = await getUserFromToken(cleanToken);
      
      console.log("4. Usuario encontrado:", user ? user.email : "NULO"); // <--- LOG NUEVO
      
      return { user };
    }
  });

  const { url } = await server.listen();
  console.log(`Servidor listo en ${url}`);
};

start();