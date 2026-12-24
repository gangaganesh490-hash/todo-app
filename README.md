public link:https://todo-app-3-y090.onrender.com
# REST API Based To-Do Application
Node.js, Express, PostgreSQL (Neon), HTML, CSS and JavaScript.

## Run
1. Create a file named `.env` containing `DATABASE_URL=your-connection-string`
2. `npm install`
3. `node --env-file=.env server.js`
4. Open http://localhost:3000

On Render: build `npm install`, start `npm start`, and add `DATABASE_URL` under Environment.

## REST API
| Method | Route | Action |
|---|---|---|
| GET | /api/todos | List tasks |
| POST | /api/todos | Create a task |
| PUT | /api/todos/:id | Update a task |
| DELETE | /api/todos/:id | Delete a task |
