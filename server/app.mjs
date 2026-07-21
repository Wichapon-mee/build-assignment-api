import express from "express";
import connectionPool from "./utils/db.mjs";

const app = express();
const port = 4001;
app.use(express.json());

app.get("/test", (req, res) => {
  return res.json("Server API is working 🚀");
});

app.get("/test-db", async (req, res) => {
  try {
    const { rows } = await connectionPool.query("SELECT NOW()");
    return res.json(rows);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// // Read all
app.get("/users", async (req, res) => {
  try {
    const result = await connectionPool.query(`
      SELECT 
        user_id,
        username,
        firstname,
        lastname,
        created_at,
        updated_at,
        last_logged_in
      FROM users
      ORDER BY user_id ASC
    `);

    return res.status(200).json({
      message: "Get all users successfully",
      users: result.rows,
    });
  } catch (error) {
    console.error("Get users failed:", error);

    return res.status(500).json({
      error: "Cannot get users",
    });
  }
});

// Create a new assignment
app.post("/assignments", async (req, res) => {
  // 1. ดึงข้อมูลที่ส่งมาจาก Client (Body)
  const { title, content, category } = req.body;

  // 2. ตรวจสอบข้อมูล (Validation) หากมีข้อมูลไม่ครบถ้วนให้ส่ง Status 400
  if (!title || !content || !category) {
    return res.status(400).json({
      message: "Server could not create assignment because there are missing data from client",
    });
  }

  try {
    // 3. บันทึกข้อมูลลงฐานข้อมูลด้วย Raw SQL ผ่าน connectionPool
    // (ใช้ $1, $2, $3 เพื่อป้องกันการโจมตีแบบ SQL Injection ตามสไตล์อาจารย์)
    await connectionPool.query(
      `
      INSERT INTO assignments (title, content, category)
      VALUES ($1, $2, $3)
      `,
      [title, content, category]
    );

    // 4. เมื่อบันทึกสำเร็จ ให้ตอบกลับด้วย Status 201 และข้อความตามเอกสาร
    return res.status(201).json({
      message: "Created assignment sucessfully",
    });
  } catch (error) {
    // 5. หากระบบหรือฐานข้อมูลมีปัญหา ให้ล็อก error และตอบกลับด้วย Status 500
    console.error("Database error details:", error);

    return res.status(500).json({
      message: "Server could not create assignment because database connection",
    });
  }
});


app.listen(port, () => {
  console.log(`Server is running at ${port}`);
});
