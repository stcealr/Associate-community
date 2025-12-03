const express = require('express');
const db = require('./db');
const path = require('path');
const bcrypt = require('bcrypt');
const saltRounds = 10;

const cookieParser = require('cookie-parser');
const session = require = require('express-session'); 
const app = express();
const port = 8080;

// 클라이언트가 보낸 쿠키를 req.cookies로 읽어들임
app.use(cookieParser());

// 쿠키에서 세션 ID를 찾아 req.session에 세션 데이터를 로드함
app.use(session({
    secret: 'YOUR_VERY_STRONG_SECRET_KEY_FOR_SESSION', 
    resave: false,
    saveUninitialized: false, 
    cookie: {
        maxAge: 3600000,
        httpOnly: true
    }
}));

// POST 요청의 본문 데이터를 req.body로 파싱
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// 정적 파일 핸들링
app.use(express.static(path.join(__dirname, 'public')));


const requireLogin = (req, res, next) => {
    if (req.session.username) {
        next();
    } else {
        if (req.originalUrl.startsWith('/api/')) {
            return res.status(401).json({ success: false, message: '세션이 만료되었거나 로그인이 필요합니다.' });
        } 
        res.redirect('/sign-in');
    }
};


// --- GET 라우트 (HTML 페이지 이동) ---

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/sign-in', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'sign-in.html'));
});

app.get('/sign-up', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'sign-up.html'));
});

app.get('/sign-up-success', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'sign-up-success.html'));
});

app.get('/detail', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'detail.html'));
});

// 로그인 필수 페이지
app.get('/write', requireLogin, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'write.html'));
});


// --- POST 라우트 (데이터 처리 및 API) ---

// 회원가입 처리 (bcrypt를 사용하여 비밀번호 해싱)
app.post('/register', async (req, res) => {
    const {username, email, password, confirmpassword} = req.body;

    if(username != null && email != null && password != confirmpassword) {
        res.json({message: "비밀번호가 일치하지 않습니다"});
    } else if(username != null && email != null && password == confirmpassword) {
        try {
            // 비밀번호를 해싱합니다.
            const hashedPassword = await bcrypt.hash(password, saltRounds);

            const [result] = await db.query(
                // 해싱된 비밀번호를 저장합니다.
                'INSERT INTO user (datetime, username, email, password) VALUES (NOW(), ?, ?, ?)',
                [username, email, hashedPassword]
            );
            res.json({success: true});
        } catch (error) {
            console.error('Registration error:', error);
            res.status(409).json({message: '이미 존재하는 이름이나 이메일입니다'}); 
        }
    }
});

// 로그인 처리 (bcrypt를 사용하여 비밀번호 검증)
app.post('/login', async (req, res) => {
    const {email, password} = req.body;

    try {
        // DB에서 이메일로 사용자 정보와 해시된 비밀번호를 가져옴
        const [rows] = await db.query(
            'SELECT username, email, password AS hashedPassword FROM user WHERE email=?',
            [email]
        );

        if (rows.length > 0) {
            const user = rows[0];

            // 입력된 비밀번호와 DB의 해시된 비밀번호를 비교함
            const match = await bcrypt.compare(password, user.hashedPassword);

            if (match) {
                // 비밀번호 일치
                req.session.username = user.username;
                
                req.session.save(err => {
                    if (err) {
                        console.error('Session save error:', err);
                        return res.status(500).json({ success: false, message: '로그인 처리 중 오류가 발생했습니다.' });
                    }
                    
                    res.json({ 
                        success: true, 
                        username: user.username 
                    });
                });
            } else {
                // 비밀번호 불일치
                 res.status(401).json({ success: false, message: '이메일이나 비밀번호가 다릅니다' });
            }

        } else {
             // 사용자 이메일이 DB에 없음
             res.status(401).json({ success: false, message: '이메일이나 비밀번호가 다릅니다' });
        }
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
    }
});

// 로그아웃 처리
app.post('/logout', (req, res) => {
    
    req.session.destroy(err => {
        if (err) {
            console.error('Session destruction error:', err);
            return res.status(500).json({ success: false, message: '로그아웃 처리 중 오류가 발생했습니다.' });
        }
        res.clearCookie('connect.sid');
        res.json({ success: true, message: '로그아웃되었습니다.' });
    });
});

// 로그인 상태 확인 및 사용자 이름 반환 API
app.get('/api/auth/status', (req, res) => {
    // req.session.username이 있다면 로그인 상태
    if (req.session.username) {
        res.json({ loggedIn: true, username: req.session.username });
    } else {
        res.json({ loggedIn: false });
    }
});

//  --- 게시글 등록 API ---
app.post('/api/posts/up', requireLogin, async (req, res) => {
    const { title, content } = req.body;
    const author = req.session.username; 
    
    if (!author) {
        return res.status(401).json({ success: false, message: '세션에서 사용자 정보를 찾을 수 없습니다. 다시 로그인해주세요.' });
    }

    try {
        const [result] = await db.query(
            'INSERT INTO posts (title, author, content, created_at) VALUES (?, ?, ?, NOW())',
            [title, author, content]
        );
        res.json({ success: true, data: result });
    } catch (error) {
        console.error('Error submitting post:', error);
        res.status(500).json({ success: false, message: `서버 오류가 발생했습니다. (SQL Error: ${error.message})` });
    }
});

//  --- 게시글 목록 조회 API ---
app.get('/api/posts', async (req, res) => {
    const searchTerm = req.query.search;
    let query = 'SELECT id, title, author, created_at FROM posts';
    let params = [];

    if (searchTerm) {

        query += ' WHERE title LIKE ?';
        params.push(`%${searchTerm}%`);
    }

    query += ' ORDER BY created_at DESC';

    try {
        const [rows] = await db.query(query, params);
        res.json({data: rows });
    } catch (error) {
        console.error('Error fetching posts:', error);
        res.status(500).json({message: '서버 오류가 발생했습니다.' });
    }
});

//  --- 게시글 상세 조회 API ---    
app.get('/api/posts/:id', async (req, res) => {
    const postId = req.params.id;
    try {
        const [rows] = await db.query('SELECT * FROM posts WHERE id = ?', [postId]);

        if (rows.length > 0) {
            res.status(200).json({ success: true, data: rows[0] });
        } else {
            res.status(404).json({ success: false, message: '게시글을 찾을 수 없습니다.' });
        }
    } catch (error) {
        console.error('Error fetching post detail:', error);
        res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
    }
});

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});