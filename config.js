import sql from "mssql";

// Database Configuration
export const dbConfig = {
    user: 'User1',
    password: 'User1',
    server: 'localhost',
    database:'EventB',
    options: {
        encrypt: false,
        trustServerCertificate: true
    }
};

// Initialize Database Connection
export const initDatabase = async () => {
    try {
        await sql.connect(dbConfig);
        console.log("Connected to the database");
    } catch (err) {
        console.error("SQL error", err);
    }
};

// Email Configuration
export const emailConfig = {
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
        user: "your email",
        pass: "your password"
    }
};

export const dataFilePath = "user_data.json";
