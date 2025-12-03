const mysql = require('mysql2/promise');
require('dotenv').config(); 

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
});

module.exports = pool;

pool.getConnection()
    .then(connection => {
        console.log('MySQL DB에 성공적으로 연결되었습니다.');
        connection.release();
    })
    .catch(err => {
        console.error('DB 연결 오류:', err.message);
    });

module.exports = pool;