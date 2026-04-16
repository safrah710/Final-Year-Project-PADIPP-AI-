import express from 'express';
import cors from 'cors';
import 'dotenv/config.js';
import controller from './Controller/index.js';
import connectDB from './Model/index.js'; // ✅ ADD THIS

const app = express();

// ✅ CONNECT DATABASE FIRST
connectDB();

app.use(express.json());
app.use(cors());
app.use(controller);

// ✅ FIX PORT ORDER
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`App is running at ${PORT}`);
});