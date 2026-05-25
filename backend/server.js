const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 8080;

app.use(cors());
app.use(bodyParser.json());

const dataDir = path.join(__dirname, 'data');
const gameRecordsFile = path.join(dataDir, 'gameRecords.json');
const extractedWordsFile = path.join(dataDir, 'extractedWords.json');
const userErrorWordsFile = path.join(dataDir, 'userErrorWords.json');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

if (!fs.existsSync(gameRecordsFile)) {
  fs.writeFileSync(gameRecordsFile, JSON.stringify([], null, 2));
}

if (!fs.existsSync(extractedWordsFile)) {
  fs.writeFileSync(extractedWordsFile, JSON.stringify([], null, 2));
}

if (!fs.existsSync(userErrorWordsFile)) {
  fs.writeFileSync(userErrorWordsFile, JSON.stringify({}, null, 2));
}

const rooms = new Map();
const ROOM_EXPIRE_MS = 10 * 60 * 1000;

function generateRoomCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

function getOrCreateRoom(roomId) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, {
      id: roomId,
      players: [],
      status: 'waiting',
      wordIndex: 0,
      createdAt: Date.now(),
      lastActivity: Date.now()
    });
  }
  return rooms.get(roomId);
}

function cleanupExpiredRooms() {
  const now = Date.now();
  for (const [roomId, room] of rooms) {
    if (now - room.lastActivity > ROOM_EXPIRE_MS) {
      rooms.delete(roomId);
    }
  }
}

setInterval(cleanupExpiredRooms, 60 * 1000);

app.post('/api/records', (req, res) => {
  try {
    const { score, correctCount, totalWords, duration, vocabulary } = req.body;
    
    const records = JSON.parse(fs.readFileSync(gameRecordsFile, 'utf-8'));
    const newRecord = {
      id: Date.now(),
      score,
      correctCount,
      totalWords,
      duration,
      vocabulary: vocabulary || 'default',
      timestamp: new Date().toISOString()
    };
    
    records.push(newRecord);
    fs.writeFileSync(gameRecordsFile, JSON.stringify(records, null, 2));
    
    res.status(201).json({ success: true, record: newRecord });
  } catch (error) {
    console.error('保存记录失败:', error);
    res.status(500).json({ success: false, error: '保存记录失败' });
  }
});

app.get('/api/records', (req, res) => {
  try {
    const records = JSON.parse(fs.readFileSync(gameRecordsFile, 'utf-8'));
    records.sort((a, b) => b.score - a.score);
    res.json({ success: true, records: records.slice(0, 10) });
  } catch (error) {
    console.error('获取记录失败:', error);
    res.status(500).json({ success: false, error: '获取记录失败' });
  }
});

app.post('/api/extracted-words', (req, res) => {
  try {
    const { word, gameSessionId } = req.body;
    
    const extractedWords = JSON.parse(fs.readFileSync(extractedWordsFile, 'utf-8'));
    const newEntry = {
      id: Date.now(),
      word,
      gameSessionId,
      timestamp: new Date().toISOString()
    };
    
    extractedWords.push(newEntry);
    fs.writeFileSync(extractedWordsFile, JSON.stringify(extractedWords, null, 2));
    
    res.status(201).json({ success: true, entry: newEntry });
  } catch (error) {
    console.error('保存抽取单词失败:', error);
    res.status(500).json({ success: false, error: '保存抽取单词失败' });
  }
});

app.get('/api/extracted-words/:gameSessionId', (req, res) => {
  try {
    const { gameSessionId } = req.params;
    const extractedWords = JSON.parse(fs.readFileSync(extractedWordsFile, 'utf-8'));
    const sessionWords = extractedWords.filter(w => w.gameSessionId === gameSessionId);
    res.json({ success: true, words: sessionWords.map(w => w.word) });
  } catch (error) {
    console.error('获取抽取单词失败:', error);
    res.status(500).json({ success: false, error: '获取抽取单词失败' });
  }
});

app.post('/api/error-words', (req, res) => {
  try {
    const { userId, word, vocabulary, action } = req.body;
    
    const errorWords = JSON.parse(fs.readFileSync(userErrorWordsFile, 'utf-8'));
    const userKey = userId || 'anonymous';
    
    if (!errorWords[userKey]) {
      errorWords[userKey] = {
        cet4: {},
        cet6: {},
        ielts: {},
        default: {}
      };
    }
    
    const vocabKey = vocabulary || 'default';
    const userVocab = errorWords[userKey][vocabKey];
    
    if (action === 'add') {
      if (!userVocab[word]) {
        userVocab[word] = {
          count: 1,
          lastWrong: Date.now()
        };
      } else {
        userVocab[word].count++;
        userVocab[word].lastWrong = Date.now();
      }
    } else if (action === 'reduce') {
      if (userVocab[word]) {
        userVocab[word].count--;
        if (userVocab[word].count <= 0) {
          delete userVocab[word];
        }
      }
    }
    
    fs.writeFileSync(userErrorWordsFile, JSON.stringify(errorWords, null, 2));
    
    const result = Object.entries(userVocab)
      .map(([word, data]) => ({ word, count: data.count, lastWrong: data.lastWrong }))
      .sort((a, b) => b.count - a.count);
    
    res.json({ success: true, errorWords: result });
  } catch (error) {
    console.error('保存易错词失败:', error);
    res.status(500).json({ success: false, error: '保存易错词失败' });
  }
});

app.get('/api/error-words/:userId?', (req, res) => {
  try {
    const { userId } = req.params;
    const { vocabulary } = req.query;
    
    const errorWords = JSON.parse(fs.readFileSync(userErrorWordsFile, 'utf-8'));
    const userKey = userId || 'anonymous';
    const vocabKey = vocabulary || 'default';
    
    const userVocab = errorWords[userKey]?.[vocabKey] || {};
    
    const result = Object.entries(userVocab)
      .map(([word, data]) => ({ word, count: data.count, lastWrong: data.lastWrong }))
      .sort((a, b) => b.count - a.count);
    
    res.json({ success: true, errorWords: result });
  } catch (error) {
    console.error('获取易错词失败:', error);
    res.status(500).json({ success: false, error: '获取易错词失败' });
  }
});

app.post('/api/rooms/create', (req, res) => {
  try {
    const { playerName, vocabulary } = req.body;
    
    let roomId;
    let attempts = 0;
    do {
      roomId = generateRoomCode();
      attempts++;
    } while (rooms.has(roomId) && attempts < 100);
    
    if (rooms.has(roomId)) {
      return res.status(500).json({ success: false, error: '无法创建房间，请稍后重试' });
    }
    
    const room = {
      id: roomId,
      players: [{
        id: Date.now().toString(),
        name: playerName,
        score: 0,
        correctCount: 0,
        totalCount: 0,
        ready: false,
        lastAnswerIndex: -1
      }],
      vocabulary: vocabulary || 'cet4',
      status: 'waiting',
      wordIndex: 0,
      startTime: null,
      createdAt: Date.now(),
      lastActivity: Date.now()
    };
    
    rooms.set(roomId, room);
    
    res.json({ 
      success: true, 
      room: {
        id: room.id,
        players: room.players,
        vocabulary: room.vocabulary,
        status: room.status
      },
      playerId: room.players[0].id
    });
  } catch (error) {
    console.error('创建房间失败:', error);
    res.status(500).json({ success: false, error: '创建房间失败' });
  }
});

app.post('/api/rooms/join', (req, res) => {
  try {
    const { roomId, playerName } = req.body;
    
    const room = rooms.get(roomId.toUpperCase());
    
    if (!room) {
      return res.status(404).json({ success: false, error: '房间不存在' });
    }
    
    if (room.players.length >= 2) {
      return res.status(400).json({ success: false, error: '房间已满' });
    }
    
    if (room.status !== 'waiting') {
      return res.status(400).json({ success: false, error: '游戏已开始，无法加入' });
    }
    
    const newPlayer = {
      id: Date.now().toString(),
      name: playerName,
      score: 0,
      correctCount: 0,
      totalCount: 0,
      ready: false,
      lastAnswerIndex: -1
    };
    
    room.players.push(newPlayer);
    room.lastActivity = Date.now();
    
    res.json({ 
      success: true, 
      room: {
        id: room.id,
        players: room.players,
        vocabulary: room.vocabulary,
        status: room.status
      },
      playerId: newPlayer.id
    });
  } catch (error) {
    console.error('加入房间失败:', error);
    res.status(500).json({ success: false, error: '加入房间失败' });
  }
});

app.post('/api/rooms/:roomId/ready', (req, res) => {
  try {
    const { roomId } = req.params;
    const { playerId, ready } = req.body;
    
    const room = rooms.get(roomId.toUpperCase());
    
    if (!room) {
      return res.status(404).json({ success: false, error: '房间不存在' });
    }
    
    const player = room.players.find(p => p.id === playerId);
    if (!player) {
      return res.status(404).json({ success: false, error: '玩家不存在' });
    }
    
    player.ready = ready !== false;
    room.lastActivity = Date.now();
    
    const allReady = room.players.length === 2 && room.players.every(p => p.ready);
    
    if (allReady && room.status === 'waiting') {
      room.status = 'playing';
      room.startTime = Date.now();
      room.wordIndex = 0;
      room.players.forEach(p => {
        p.score = 0;
        p.correctCount = 0;
        p.totalCount = 0;
        p.lastAnswerIndex = -1;
      });
    }
    
    res.json({ 
      success: true, 
      room: {
        id: room.id,
        players: room.players,
        vocabulary: room.vocabulary,
        status: room.status,
        wordIndex: room.wordIndex,
        startTime: room.startTime
      }
    });
  } catch (error) {
    console.error('准备状态更新失败:', error);
    res.status(500).json({ success: false, error: '准备状态更新失败' });
  }
});

app.post('/api/rooms/:roomId/submit', (req, res) => {
  try {
    const { roomId } = req.params;
    const { playerId, wordIndex, correct, word } = req.body;
    
    const room = rooms.get(roomId.toUpperCase());
    
    if (!room) {
      return res.status(404).json({ success: false, error: '房间不存在' });
    }
    
    if (room.status !== 'playing') {
      return res.status(400).json({ success: false, error: '游戏未开始' });
    }
    
    const player = room.players.find(p => p.id === playerId);
    if (!player) {
      return res.status(404).json({ success: false, error: '玩家不存在' });
    }
    
    if (wordIndex <= player.lastAnswerIndex) {
      return res.json({ 
        success: true, 
        room: {
          id: room.id,
          players: room.players,
          status: room.status,
          wordIndex: room.wordIndex
        }
      });
    }
    
    player.totalCount++;
    player.lastAnswerIndex = wordIndex;
    
    if (correct) {
      player.correctCount++;
      const wordLength = word ? word.length : 5;
      player.score += wordLength * 10;
    }
    
    room.lastActivity = Date.now();
    
    const allAnswered = room.players.every(p => p.lastAnswerIndex >= wordIndex);
    
    if (allAnswered) {
      room.wordIndex = wordIndex + 1;
    }
    
    const elapsed = (Date.now() - (room.startTime || Date.now())) / 1000;
    if (elapsed >= 60) {
      room.status = 'finished';
    }
    
    res.json({ 
      success: true, 
      room: {
        id: room.id,
        players: room.players,
        status: room.status,
        wordIndex: room.wordIndex,
        allAnswered
      }
    });
  } catch (error) {
    console.error('提交答案失败:', error);
    res.status(500).json({ success: false, error: '提交答案失败' });
  }
});

app.get('/api/rooms/:roomId/poll', (req, res) => {
  try {
    const { roomId } = req.params;
    const { lastStatus, lastWordIndex } = req.query;
    
    const room = rooms.get(roomId.toUpperCase());
    
    if (!room) {
      return res.status(404).json({ success: false, error: '房间不存在' });
    }
    
    room.lastActivity = Date.now();
    
    const elapsed = room.startTime ? (Date.now() - room.startTime) / 1000 : 0;
    if (room.status === 'playing' && elapsed >= 60) {
      room.status = 'finished';
    }
    
    const hasChange = 
      lastStatus !== room.status || 
      parseInt(lastWordIndex || 0) !== room.wordIndex;
    
    res.json({ 
      success: true, 
      room: {
        id: room.id,
        players: room.players,
        vocabulary: room.vocabulary,
        status: room.status,
        wordIndex: room.wordIndex,
        startTime: room.startTime,
        elapsed
      },
      hasChange
    });
  } catch (error) {
    console.error('轮询房间状态失败:', error);
    res.status(500).json({ success: false, error: '轮询房间状态失败' });
  }
});

app.post('/api/rooms/:roomId/leave', (req, res) => {
  try {
    const { roomId } = req.params;
    const { playerId } = req.body;
    
    const room = rooms.get(roomId.toUpperCase());
    
    if (!room) {
      return res.json({ success: true });
    }
    
    const playerIndex = room.players.findIndex(p => p.id === playerId);
    if (playerIndex !== -1) {
      room.players.splice(playerIndex, 1);
    }
    
    if (room.players.length === 0) {
      rooms.delete(roomId.toUpperCase());
    } else {
      room.lastActivity = Date.now();
      room.status = 'waiting';
      room.players.forEach(p => p.ready = false);
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('离开房间失败:', error);
    res.status(500).json({ success: false, error: '离开房间失败' });
  }
});

app.get('/api/rooms/:roomId', (req, res) => {
  try {
    const { roomId } = req.params;
    
    const room = rooms.get(roomId.toUpperCase());
    
    if (!room) {
      return res.status(404).json({ success: false, error: '房间不存在' });
    }
    
    res.json({ 
      success: true, 
      room: {
        id: room.id,
        players: room.players,
        vocabulary: room.vocabulary,
        status: room.status,
        wordIndex: room.wordIndex,
        startTime: room.startTime
      }
    });
  } catch (error) {
    console.error('获取房间信息失败:', error);
    res.status(500).json({ success: false, error: '获取房间信息失败' });
  }
});

app.listen(PORT, () => {
  console.log(`单词拼写冲刺游戏后端服务已启动: http://localhost:${PORT}`);
});
