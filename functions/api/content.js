export async function onRequest(context) {
  const { request, env } = context;

  const headers = {
    "Content-Type": "application/json"
  };

  try {
    if (!env.DB) {
      return Response.json(
        { error: "Database binding DB not found" },
        { status: 500 }
      );
    }

    await env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS articles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `).run();

    await env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `).run();

    if (request.method === "GET") {
      const type = new URL(request.url).searchParams.get("type");

      if (type === "articles") {
        const result = await env.DB.prepare(
          "SELECT * FROM articles ORDER BY id DESC"
        ).all();

        return Response.json(result.results, { headers });
      }

      if (type === "products") {
        const result = await env.DB.prepare(
          "SELECT * FROM products ORDER BY id DESC"
        ).all();

        return Response.json(result.results, { headers });
      }

      return Response.json({ error: "Invalid type" }, { status: 400 });
    }

    if (request.method === "POST") {
      const data = await request.json();

      if (data.type === "article" && data.title && data.content) {
        await env.DB.prepare(
          "INSERT INTO articles (title, content) VALUES (?, ?)"
        ).bind(data.title, data.content).run();

        return Response.json({ success: true });
      }

      if (data.type === "product" && data.name && data.description) {
        await env.DB.prepare(
          "INSERT INTO products (name, description) VALUES (?, ?)"
        ).bind(data.name, data.description).run();

        return Response.json({ success: true });
      }

      return Response.json({ error: "Invalid data" }, { status: 400 });
    }

    return Response.json(
      { error: "Method not allowed" },
      { status: 405 }
    );

  } catch (error) {
    return Response.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
