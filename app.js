const express = require('express')
const path = require('path')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const bcrypt = require('bcrypt')

const app = express()
app.use(express.json())

const dbPath = path.join(__dirname, 'userData.db')
let db = null

const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Server Running at http://localhost:3000/')
    })
  } catch (e) {
    console.log(`DB Error: ${e.message}`)
    process.exit(1)
  }
}

initializeDBAndServer()

// API 1: Register User
app.post('/register', async (request, response) => {
  const {username, name, password, gender, location} = request.body

  const selectUserQuery = `SELECT * FROM user WHERE username = '${username}';`
  const dbUser = await db.get(selectUserQuery)

  if (dbUser !== undefined) {
    // Scenario 1: User already exists
    response.status(400)
    response.send('User already exists')
  } else if (password.length < 5) {
    // Scenario 2: Password is too short
    response.status(400)
    response.send('Password is too short')
  } else {
    // Scenario 3: Successful registration
    const hashedPassword = await bcrypt.hash(password, 10)
    const createUserQuery = `
      INSERT INTO 
        user (username, name, password, gender, location) 
      VALUES 
        (
          '${username}', 
          '${name}', 
          '${hashedPassword}', 
          '${gender}', 
          '${location}'
        );`
    await db.run(createUserQuery)
    response.status(200)
    response.send('User created successfully')
  }
})

// API 2: Login User
app.post('/login', async (request, response) => {
  const {username, password} = request.body

  const selectUserQuery = `SELECT * FROM user WHERE username = '${username}';`
  const dbUser = await db.get(selectUserQuery)

  if (dbUser === undefined) {
    // Scenario 1: Unregistered user
    response.status(400)
    response.send('Invalid user')
  } else {
    const isPasswordMatched = await bcrypt.compare(password, dbUser.password)
    if (isPasswordMatched === true) {
      // Scenario 3: Successful login
      response.status(200)
      response.send('Login success!')
    } else {
      // Scenario 2: Incorrect password
      response.status(400)
      response.send('Invalid password')
    }
  }
})

// API 3: Change Password
app.put('/change-password', async (request, response) => {
  const {username, oldPassword, newPassword} = request.body

  const selectUserQuery = `SELECT * FROM user WHERE username = '${username}';`
  const dbUser = await db.get(selectUserQuery)

  // Since the user already exists in this practice scenario, we directly verify password
  const isPasswordMatched = await bcrypt.compare(oldPassword, dbUser.password)

  if (isPasswordMatched === false) {
    // Scenario 1: Incorrect current password
    response.status(400)
    response.send('Invalid current password')
  } else if (newPassword.length < 5) {
    // Scenario 2: New password is too short
    response.status(400)
    response.send('Password is too short')
  } else {
    // Scenario 3: Successful password update
    const encryptedNewPassword = await bcrypt.hash(newPassword, 10)
    const updatePasswordQuery = `
      UPDATE 
        user 
      SET 
        password = '${encryptedNewPassword}' 
      WHERE 
        username = '${username}';`
    await db.run(updatePasswordQuery)
    response.status(200)
    response.send('Password updated')
  }
})

module.exports = app
