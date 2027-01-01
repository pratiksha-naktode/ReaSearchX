import Ateve from "ateve";
import dotenv from "dotenv";

dotenv.config();

const client = new Ateve({
    apiKey: process.env.ATIVE_AI_KEY || process.env.ATEVE_API_KEY,
});

export default client;
