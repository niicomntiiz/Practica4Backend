import { ObjectId } from "mongodb";
import { getDB } from "../db/db";
import { createUser, validateUser } from "../collection/userProjects";
import { signToken } from "../auth";
import { IResolvers } from "@graphql-tools/utils";

const usersCollection = () => getDB().collection("users");
const projectsCollection = () => getDB().collection("projects");
const tasksCollection = () => getDB().collection("tasks");

export const resolvers: IResolvers = {
  Query: {
    users: async () => {
      return await usersCollection().find().toArray();
    },

    project: async (_, { id }: { id: string }) => {
      if (!ObjectId.isValid(id)) throw new Error("ID inválido");
      return await projectsCollection().findOne({ _id: new ObjectId(id) });
    },

    me: async (_, __, context: { user: any }) => {
      if (!context.user) return null;
      return context.user;
    }
  },

  User: {
    id: (parent: any) => parent._id.toString(),
    projects: async (parent: any) => {
      return await projectsCollection().find({
        $or: [{ owner: parent._id }, { members: parent._id }]
      }).toArray();
    }
  },

  Project: {
    id: (parent: any) => parent._id.toString(),
    owner: async (parent: any) => {
      return await usersCollection().findOne({ _id: parent.owner });
    },
    members: async (parent: any) => {
      const membersIds = parent.members || [];
      return await usersCollection().find({ _id: { $in: membersIds } }).toArray();
    },
    tasks: async (parent: any) => {
      return await tasksCollection().find({ projectId: parent._id }).toArray();
    }
  },

  Task: {
    id: (parent: any) => parent._id.toString(),
    assignedTo: async (parent: any) => {
      if (!parent.assignedTo) return null;
      return await usersCollection().findOne({ _id: parent.assignedTo });
    }
  },

  Mutation: {
    register: async (_, { username, email, password }: any) => {
      const userExists = await usersCollection().findOne({ email });
      if (userExists) throw new Error("Usuario ya existe");

      const userId = await createUser(username, email, password);
      const token = signToken(userId.toString());
      
      const user = await usersCollection().findOne({ _id: userId });
      return { token, user };
    },

    login: async (_, { email, password }: any) => {
      const user = await validateUser(email, password);
      if (!user) throw new Error("Credenciales incorrectas");
      
      const token = signToken(user._id.toString());
      return { token, user };
    },

    createProject: async (_, { name, description, startDate, endDate, members }: any, context: { user: any }) => {
      if (!context.user) throw new Error("No autenticado");

      const membersIds = members ? members.map((id: string) => new ObjectId(id)) : [];

      const newProject = {
        name,
        description,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        owner: context.user._id,
        members: membersIds
      };

      const result = await projectsCollection().insertOne(newProject);
      return { ...newProject, _id: result.insertedId };
    },

    updateProject: async (_, { id, name, description, startDate, endDate }: any, context: { user: any }) => {
        if (!context.user) throw new Error("No autenticado");
        const pId = new ObjectId(id);

        const project = await projectsCollection().findOne({ _id: pId });
        if (!project) throw new Error("No existe");
        if (project.owner.toString() !== context.user._id.toString()) throw new Error("No eres el dueño");

        const updates: any = {};
        if (name) updates.name = name;
        if (description) updates.description = description;
        if (startDate) updates.startDate = new Date(startDate);
        if (endDate) updates.endDate = new Date(endDate);

        await projectsCollection().updateOne({ _id: pId }, { $set: updates });
        return await projectsCollection().findOne({ _id: pId });
    },

    deleteProject: async (_, { id }: any, context: { user: any }) => {
        if (!context.user) throw new Error("No autenticado");
        const pId = new ObjectId(id);
        
        const project = await projectsCollection().findOne({ _id: pId });
        if (!project) throw new Error("No existe");
        if (project.owner.toString() !== context.user._id.toString()) throw new Error("No eres el dueño");

        await tasksCollection().deleteMany({ projectId: pId });
        await projectsCollection().deleteOne({ _id: pId });
        
        return "Proyecto eliminado";
    },

    addMember: async (_, { projectId, userId }: any, context: { user: any }) => {
        if (!context.user) throw new Error("No autenticado");
        const pId = new ObjectId(projectId);
        
        const project = await projectsCollection().findOne({ _id: pId });
        if (!project) throw new Error("No existe");
        if (project.owner.toString() !== context.user._id.toString()) throw new Error("Solo el dueño añade miembros");

        await projectsCollection().updateOne(
            { _id: pId }, 
            { $addToSet: { members: new ObjectId(userId) } }
        );
        return await projectsCollection().findOne({ _id: pId });
    },

    createTask: async (_, { projectId, title, priority, assignedTo, dueDate }: any, context: { user: any }) => {
        if (!context.user) throw new Error("No autenticado");
        const pId = new ObjectId(projectId);

        const project = await projectsCollection().findOne({ _id: pId });
        if (!project) throw new Error("Proyecto no existe");

        const newTask = {
            title,
            projectId: pId,
            status: "PENDING",
            priority,
            assignedTo: assignedTo ? new ObjectId(assignedTo) : null,
            dueDate: dueDate ? new Date(dueDate) : null
        };

        const result = await tasksCollection().insertOne(newTask);
        return { ...newTask, _id: result.insertedId };
    },

    updateTaskStatus: async (_, { taskId, status }: any, context: { user: any }) => {
        if (!context.user) throw new Error("No autenticado");
        const tId = new ObjectId(taskId);

        await tasksCollection().updateOne(
            { _id: tId },
            { $set: { status } }
        );
        return await tasksCollection().findOne({ _id: tId });
    }
  }
};