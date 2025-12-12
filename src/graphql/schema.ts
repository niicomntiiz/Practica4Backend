import { gql } from "apollo-server";

export const typeDefs = gql`
  scalar Date

  type User {
    id: ID!
    username: String!
    email: String!
    projects: [Project!]! 
  }

  type Task {
    id: ID!
    title: String!
    status: String!
    priority: String!
    dueDate: String
    assignedTo: User
  }

  type Project {
    id: ID!
    name: String!
    description: String
    startDate: String!
    endDate: String!
    owner: User!
    members: [User!]!
    tasks: [Task!]!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  type Query {
    me: User
    users: [User!]!
    project(id: ID!): Project
  }

  type Mutation {
    register(username: String!, email: String!, password: String!): AuthPayload
    login(email: String!, password: String!): AuthPayload

    createProject(name: String!, description: String, startDate: String!, endDate: String!, members: [ID!]): Project
    addMember(projectId: ID!, userId: ID!): Project
    deleteProject(id: ID!): String
    updateProject(id: ID!, name: String, description: String): Project

    createTask(projectId: ID!, title: String!, priority: String!, assignedTo: ID, dueDate: String): Task
    updateTaskStatus(taskId: ID!, status: String!): Task
  }
`;