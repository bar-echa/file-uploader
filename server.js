import app from "./app.js";
import { initDatabase } from "./config.js";

const port = 3000;

// Initialize database connection
initDatabase();

// Start server
app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});
