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

// Read all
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

// Read by id
app.get("/users/:id", async (req, res) => {
  const { id } = req.params;
  const result = await connectionPool.query(`
    SELECT * FROM users WHERE user_id = $1
  `, [id]);
  return res.status(200).json({
    message: "Get user by id successfully",
    user: result.rows[0],
  });
});

// Read all assignments
app.get("/assignments", async (req, res) => {
  try {
    const result = await connectionPool.query(`
      SELECT 
      assignment_id,
      title,
      content,
      category,
      length,
      user_id,
      status,
      created_at,
      updated_at,
      published_at
    FROM assignments
    ORDER BY assignment_id ASC
    `);

    const formattedData = result.rows.map((item, index) => ({
      [`assignment_data_${index + 1}`]: item,
    }));

    return res.status(200).json({
      data: formattedData,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server could not read assignment because database connection failed",
    });
  }
});

// Read assignment by id
app.get("/assignments/:assignmentId", async (req, res) => {
  const { assignmentId } = req.params;

  try {
    const result = await connectionPool.query(
      `
      SELECT 
        assignment_id,
        title,
        content,
        category,
        length,
        user_id,
        status,
        created_at,
        updated_at,
        published_at
      FROM assignments
      WHERE assignment_id = $1
      `,
      [assignmentId]
    );

    // ไม่เจอข้อมูล → 404
    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Server could not find a requested assignment",
      });
    }

    // เจอข้อมูล → 200
    return res.status(200).json({
      data: {
        assignment_data_1: result.rows[0],
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server could not read assignment because database connection failed",
    });
  }
});

// Update assignment by id
app.put("/assignments/:assignmentId", async (req, res) => {
  const { assignmentId } = req.params;
  const { title, content, category } = req.body;

  try {
    const result = await connectionPool.query(
      `
      UPDATE assignments
      SET
        title = $1,
        content = $2,
        category = $3,
        updated_at = CURRENT_TIMESTAMP
      WHERE assignment_id = $4
      RETURNING assignment_id
      `,
      [title, content, category, assignmentId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Server could not find a requested assignment to update",
      });
    }

    return res.status(200).json({
      message: "Updated assignment successfully",
    });
  } catch (error) {
    console.error("Update assignment failed:", error);

    return res.status(500).json({
      message: "Server could not update assignment because database connection failed",
    });
  }
});

// Delete assignment by id
app.delete("/assignments/:assignmentId", async (req, res) => {
  const { assignmentId } = req.params;

  try {
    const result = await connectionPool.query(
      `
      DELETE FROM assignments
      WHERE assignment_id = $1
      RETURNING assignment_id
      `,
      [assignmentId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Server could not find a requested assignment to delete",
      });
    }

    return res.status(200).json({
      message: "Deleted assignment successfully",
    });
  } catch (error) {
    console.error("Delete assignment failed:", error);

    return res.status(500).json({
      message: "Server could not delete assignment because database connection failed",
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
