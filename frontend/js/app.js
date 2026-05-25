class WordSprintGame {
  constructor() {
    this.gameState = {
      isPlaying: false,
      isBattleMode: false,
      score: 0,
      correctCount: 0,
      totalCount: 0,
      timeLeft: 60,
      currentWord: null,
      usedWords: [],
      lastWord: null,
      timerInterval: null,
      nextWordTimeout: null,
      gameSessionId: null,
      highScore: 0,
      selectedVocabulary: 'cet4',
      useErrorWords: false,
      errorWords: [],
      userId: this.getUserId()
    };

    this.battleState = {
      roomId: null,
      playerId: null,
      playerName: '玩家',
      isHost: false,
      isReady: false,
      lastStatus: null,
      lastWordIndex: -1,
      pollInterval: null,
      startTime: null,
      opponentScore: 0,
      currentWordIndex: 0
    };

    this.elements = {
      modeScreen: document.getElementById('modeScreen'),
      vocabScreen: document.getElementById('vocabScreen'),
      roomScreen: document.getElementById('roomScreen'),
      waitingScreen: document.getElementById('waitingScreen'),
      gameScreen: document.getElementById('gameScreen'),
      resultScreen: document.getElementById('resultScreen'),
      battleResultScreen: document.getElementById('battleResultScreen'),
      
      singleModeBtn: document.getElementById('singleModeBtn'),
      battleModeBtn: document.getElementById('battleModeBtn'),
      backToModeBtn1: document.getElementById('backToModeBtn1'),
      backToModeBtn2: document.getElementById('backToModeBtn2'),
      
      vocabButtons: document.querySelectorAll('.vocab-screen .vocab-btn'),
      errorWordsCheckbox: document.getElementById('errorWordsCheckbox'),
      startGameBtn: document.getElementById('startGameBtn'),
      
      createRoomBtn: document.getElementById('createRoomBtn'),
      joinRoomBtn: document.getElementById('joinRoomBtn'),
      roomCodeInput: document.getElementById('roomCodeInput'),
      battleVocabButtons: document.querySelectorAll('.battle-vocab-select .vocab-btn'),
      battleVocabSelect: document.getElementById('battleVocabSelect'),
      
      leaveRoomBtn: document.getElementById('leaveRoomBtn'),
      readyBtn: document.getElementById('readyBtn'),
      waitingRoomCode: document.getElementById('waitingRoomCode'),
      roomVocabName: document.getElementById('roomVocabName'),
      player1Name: document.getElementById('player1Name'),
      player2Name: document.getElementById('player2Name'),
      player1ReadyStatus: document.getElementById('player1ReadyStatus'),
      player2ReadyStatus: document.getElementById('player2ReadyStatus'),
      player1Status: document.getElementById('player1Status'),
      player2Status: document.getElementById('player2Status'),
      waitingHint: document.getElementById('waitingHint'),
      
      startScreen: document.getElementById('startScreen'),
      startBtn: document.getElementById('startBtn'),
      restartBtn: document.getElementById('restartBtn'),
      homeBtn: document.getElementById('homeBtn'),
      submitBtn: document.getElementById('submitBtn'),
      wordInput: document.getElementById('wordInput'),
      timerValue: document.getElementById('timerValue'),
      scoreValue: document.getElementById('scoreValue'),
      correctCount: document.getElementById('correctCount'),
      totalCount: document.getElementById('totalCount'),
      highScore: document.getElementById('highScore'),
      chineseMeaning: document.getElementById('chineseMeaning'),
      letterBoxes: document.getElementById('letterBoxes'),
      feedback: document.getElementById('feedback'),
      finalScore: document.getElementById('finalScore'),
      finalCorrect: document.getElementById('finalCorrect'),
      finalTotal: document.getElementById('finalTotal'),
      finalAccuracy: document.getElementById('finalAccuracy'),
      
      opponentInfo: document.getElementById('opponentInfo'),
      opponentName: document.getElementById('opponentName'),
      opponentScore: document.getElementById('opponentScore'),
      myName: document.getElementById('myName'),
      myBattleScore: document.getElementById('myBattleScore'),
      singlePlayerHeader: document.getElementById('singlePlayerHeader'),
      
      battleResultTitle: document.getElementById('battleResultTitle'),
      battleResultName1: document.getElementById('battleResultName1'),
      battleResultName2: document.getElementById('battleResultName2'),
      battleResultScore1: document.getElementById('battleResultScore1'),
      battleResultScore2: document.getElementById('battleResultScore2'),
      battleResultPlayer1: document.getElementById('battleResultPlayer1'),
      battleResultPlayer2: document.getElementById('battleResultPlayer2'),
      battleHomeBtn: document.getElementById('battleHomeBtn')
    };

    this.vocabularyMap = {
      cet4: cet4Words,
      cet6: cet6Words,
      ielts: ieltsWords,
      default: words
    };

    this.vocabularyNames = {
      cet4: '四级词汇',
      cet6: '六级词汇',
      ielts: '雅思词汇',
      default: '基础词汇'
    };

    this.API_BASE = 'http://localhost:8080';
    this.audioContext = null;
    this.init();
  }

  getUserId() {
    let userId = localStorage.getItem('wordSprintUserId');
    if (!userId) {
      userId = 'user_' + Date.now();
      localStorage.setItem('wordSprintUserId', userId);
    }
    return userId;
  }

  getCurrentVocabulary() {
    return this.vocabularyMap[this.gameState.selectedVocabulary] || words;
  }

  init() {
    this.bindEvents();
    this.loadHighScore();
    this.loadErrorWords();
  }

  bindEvents() {
    this.elements.singleModeBtn.addEventListener('click', () => this.showVocabScreen());
    this.elements.battleModeBtn.addEventListener('click', () => this.showRoomScreen());
    this.elements.backToModeBtn1.addEventListener('click', () => this.showModeScreen());
    this.elements.backToModeBtn2.addEventListener('click', () => this.showModeScreen());

    this.elements.vocabButtons.forEach(btn => {
      btn.addEventListener('click', () => this.selectVocabulary(btn));
    });

    this.elements.errorWordsCheckbox.addEventListener('change', (e) => {
      this.gameState.useErrorWords = e.target.checked;
    });

    this.elements.startGameBtn.addEventListener('click', () => this.startSingleGame());

    this.elements.createRoomBtn.addEventListener('click', () => this.createRoom());
    this.elements.joinRoomBtn.addEventListener('click', () => this.joinRoom());

    this.elements.battleVocabButtons.forEach(btn => {
      btn.addEventListener('click', () => this.selectBattleVocabulary(btn));
    });

    this.elements.leaveRoomBtn.addEventListener('click', () => this.leaveRoom());
    this.elements.readyBtn.addEventListener('click', () => this.toggleReady());

    this.elements.restartBtn.addEventListener('click', () => this.showVocabScreen());
    this.elements.homeBtn.addEventListener('click', () => this.showModeScreen());
    this.elements.battleHomeBtn.addEventListener('click', () => this.showModeScreen());
    this.elements.submitBtn.addEventListener('click', () => this.submitAnswer());
    
    this.elements.wordInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && this.gameState.isPlaying) {
        this.submitAnswer();
      }
    });

    this.elements.wordInput.addEventListener('focus', () => {
      this.handleInputFocus();
    });

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => {
        this.handleViewportResize();
      });
    }
  }

  handleInputFocus() {
    setTimeout(() => {
      if (this.elements.wordInput.scrollIntoViewIfNeeded) {
        this.elements.wordInput.scrollIntoViewIfNeeded(true);
      } else {
        this.elements.wordInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  }

  handleViewportResize() {
    if (document.activeElement === this.elements.wordInput) {
      this.handleInputFocus();
    }
  }

  showModeScreen() {
    this.hideAllScreens();
    this.elements.modeScreen.style.display = 'flex';
    this.stopPolling();
  }

  showVocabScreen() {
    this.hideAllScreens();
    this.elements.vocabScreen.style.display = 'flex';
    this.gameState.isBattleMode = false;
    this.updateVocabSelection(this.gameState.selectedVocabulary);
  }

  showRoomScreen() {
    this.hideAllScreens();
    this.elements.roomScreen.style.display = 'flex';
    this.gameState.isBattleMode = true;
    this.elements.battleVocabSelect.style.display = 'none';
    this.elements.roomCodeInput.value = '';
  }

  showWaitingScreen() {
    this.hideAllScreens();
    this.elements.waitingScreen.style.display = 'flex';
  }

  showGameScreen() {
    this.hideAllScreens();
    this.elements.gameScreen.style.display = 'flex';
    
    if (this.gameState.isBattleMode) {
      this.elements.opponentInfo.style.display = 'flex';
      this.elements.singlePlayerHeader.style.display = 'none';
    } else {
      this.elements.opponentInfo.style.display = 'none';
      this.elements.singlePlayerHeader.style.display = 'flex';
    }
  }

  showResultScreen() {
    this.hideAllScreens();
    this.elements.resultScreen.style.display = 'flex';

    this.elements.finalScore.textContent = this.gameState.score;
    this.elements.finalCorrect.textContent = this.gameState.correctCount;
    this.elements.finalTotal.textContent = this.gameState.totalCount;
    
    const accuracy = this.gameState.totalCount > 0 
      ? Math.round((this.gameState.correctCount / this.gameState.totalCount) * 100)
      : 0;
    this.elements.finalAccuracy.textContent = accuracy + '%';
  }

  showBattleResultScreen() {
    this.hideAllScreens();
    this.elements.battleResultScreen.style.display = 'flex';

    const room = this.battleState.lastRoom || { players: [] };
    const myPlayer = room.players.find(p => p.id === this.battleState.playerId);
    const opponentPlayer = room.players.find(p => p.id !== this.battleState.playerId);

    const myScore = myPlayer ? myPlayer.score : this.gameState.score;
    const opponentScore = opponentPlayer ? opponentPlayer.score : this.battleState.opponentScore;

    this.elements.battleResultName1.textContent = this.battleState.playerName;
    this.elements.battleResultName2.textContent = opponentPlayer ? opponentPlayer.name : '对手';
    this.elements.battleResultScore1.textContent = myScore;
    this.elements.battleResultScore2.textContent = opponentScore;

    if (myScore > opponentScore) {
      this.elements.battleResultTitle.textContent = '🎉 你赢了！';
      this.elements.battleResultTitle.className = 'battle-result-title win';
      this.elements.battleResultPlayer1.classList.add('winner');
      this.elements.battleResultPlayer2.classList.remove('winner');
    } else if (myScore < opponentScore) {
      this.elements.battleResultTitle.textContent = '😔 输了...';
      this.elements.battleResultTitle.className = 'battle-result-title lose';
      this.elements.battleResultPlayer2.classList.add('winner');
      this.elements.battleResultPlayer1.classList.remove('winner');
    } else {
      this.elements.battleResultTitle.textContent = '🤝 平局！';
      this.elements.battleResultTitle.className = 'battle-result-title draw';
      this.elements.battleResultPlayer1.classList.remove('winner');
      this.elements.battleResultPlayer2.classList.remove('winner');
    }
  }

  hideAllScreens() {
    this.elements.modeScreen.style.display = 'none';
    this.elements.vocabScreen.style.display = 'none';
    this.elements.roomScreen.style.display = 'none';
    this.elements.waitingScreen.style.display = 'none';
    this.elements.gameScreen.style.display = 'none';
    this.elements.resultScreen.style.display = 'none';
    this.elements.battleResultScreen.style.display = 'none';
  }

  selectVocabulary(btn) {
    const vocab = btn.dataset.vocab;
    this.gameState.selectedVocabulary = vocab;
    this.updateVocabSelection(vocab);
  }

  updateVocabSelection(selectedVocab) {
    this.elements.vocabButtons.forEach(btn => {
      if (btn.dataset.vocab === selectedVocab) {
        btn.classList.add('selected');
      } else {
        btn.classList.remove('selected');
      }
    });
  }

  selectBattleVocabulary(btn) {
    const vocab = btn.dataset.vocab;
    this.gameState.selectedVocabulary = vocab;
    this.elements.battleVocabButtons.forEach(b => {
      if (b.dataset.vocab === vocab) {
        b.classList.add('selected');
      } else {
        b.classList.remove('selected');
      }
    });
  }

  async loadHighScore() {
    try {
      const response = await fetch(`${this.API_BASE}/api/records`);
      const data = await response.json();
      if (data.success && data.records.length > 0) {
        this.gameState.highScore = data.records[0].score;
        this.elements.highScore.textContent = this.gameState.highScore;
      }
    } catch (error) {
      console.log('无法连接到后端，使用本地最高分');
      const localHighScore = localStorage.getItem('wordSprintHighScore');
      if (localHighScore) {
        this.gameState.highScore = parseInt(localHighScore);
        this.elements.highScore.textContent = this.gameState.highScore;
      }
    }
  }

  async loadErrorWords() {
    try {
      const response = await fetch(
        `${this.API_BASE}/api/error-words/${this.gameState.userId}?vocabulary=${this.gameState.selectedVocabulary}`
      );
      const data = await response.json();
      if (data.success) {
        this.gameState.errorWords = data.errorWords;
      }
    } catch (error) {
      console.log('无法加载易错词');
      this.gameState.errorWords = [];
    }
  }

  async saveErrorWord(word, action = 'add') {
    try {
      await fetch(`${this.API_BASE}/api/error-words`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userId: this.gameState.userId,
          word: word.english,
          vocabulary: this.gameState.selectedVocabulary,
          action: action
        })
      });
    } catch (error) {
      console.log('无法保存易错词');
    }
  }

  async saveGameRecord() {
    const record = {
      score: this.gameState.score,
      correctCount: this.gameState.correctCount,
      totalWords: this.gameState.totalCount,
      duration: 60,
      vocabulary: this.gameState.selectedVocabulary
    };

    try {
      await fetch(`${this.API_BASE}/api/records`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(record)
      });
    } catch (error) {
      console.log('无法保存到后端，保存到本地');
    }

    if (this.gameState.score > this.gameState.highScore) {
      this.gameState.highScore = this.gameState.score;
      localStorage.setItem('wordSprintHighScore', this.gameState.score);
    }
  }

  async saveExtractedWord(word) {
    try {
      await fetch(`${this.API_BASE}/api/extracted-words`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          word: word.english,
          gameSessionId: this.gameState.gameSessionId
        })
      });
    } catch (error) {
      console.log('无法保存抽取单词记录');
    }
  }

  getRandomWord() {
    const vocabulary = this.getCurrentVocabulary();
    let availableWords = vocabulary.filter(w => !this.gameState.usedWords.includes(w.english));
    
    if (availableWords.length === 0) {
      return null;
    }

    if (this.gameState.useErrorWords && this.gameState.errorWords.length > 0) {
      const errorWordEnglish = this.gameState.errorWords
        .filter(ew => !this.gameState.usedWords.includes(ew.word))
        .map(ew => ew.word);
      
      if (errorWordEnglish.length > 0 && Math.random() < 0.5) {
        const randomErrorWord = errorWordEnglish[Math.floor(Math.random() * errorWordEnglish.length)];
        const wordFromVocab = vocabulary.find(w => w.english === randomErrorWord);
        if (wordFromVocab) {
          return wordFromVocab;
        }
      }
    }

    const randomIndex = Math.floor(Math.random() * availableWords.length);
    return availableWords[randomIndex];
  }

  getWordByIndex(index) {
    const vocabulary = this.getCurrentVocabulary();
    const shuffled = this.getShuffledVocabulary();
    return shuffled[index % shuffled.length];
  }

  getShuffledVocabulary() {
    if (!this.gameState.shuffledVocabulary) {
      const vocabulary = [...this.getCurrentVocabulary()];
      for (let i = vocabulary.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [vocabulary[i], vocabulary[j]] = [vocabulary[j], vocabulary[i]];
      }
      this.gameState.shuffledVocabulary = vocabulary;
    }
    return this.gameState.shuffledVocabulary;
  }

  startSingleGame() {
    this.gameState.isPlaying = true;
    this.gameState.isBattleMode = false;
    this.gameState.score = 0;
    this.gameState.correctCount = 0;
    this.gameState.totalCount = 0;
    this.gameState.timeLeft = 60;
    this.gameState.usedWords = [];
    this.gameState.lastWord = null;
    this.gameState.gameSessionId = Date.now().toString();
    this.gameState.shuffledVocabulary = null;

    this.updateUI();
    this.showGameScreen();
    this.startTimer();
    this.nextWord();
    this.elements.wordInput.focus();
  }

  startBattleGame() {
    this.gameState.isPlaying = true;
    this.gameState.isBattleMode = true;
    this.gameState.score = 0;
    this.gameState.correctCount = 0;
    this.gameState.totalCount = 0;
    this.gameState.usedWords = [];
    this.gameState.shuffledVocabulary = null;
    this.battleState.currentWordIndex = 0;
    this.battleState.startTime = Date.now();

    this.updateBattleUI();
    this.showGameScreen();
    this.nextBattleWord();
    this.elements.wordInput.focus();
    this.startBattleTimer();
  }

  startTimer() {
    if (this.gameState.timerInterval) {
      clearInterval(this.gameState.timerInterval);
    }

    this.gameState.timerInterval = setInterval(() => {
      this.gameState.timeLeft--;
      this.elements.timerValue.textContent = this.gameState.timeLeft;

      if (this.gameState.timeLeft <= 10) {
        this.elements.timerValue.classList.add('warning');
      } else {
        this.elements.timerValue.classList.remove('warning');
      }

      if (this.gameState.timeLeft <= 0) {
        this.endGame();
      }
    }, 1000);
  }

  startBattleTimer() {
    if (this.gameState.timerInterval) {
      clearInterval(this.gameState.timerInterval);
    }

    this.gameState.timerInterval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - this.battleState.startTime) / 1000);
      const remaining = Math.max(0, 60 - elapsed);
      
      this.elements.myBattleScore.textContent = this.gameState.score;

      if (remaining <= 0) {
        this.endBattleGame();
      }
    }, 500);
  }

  endGame() {
    this.gameState.isPlaying = false;
    
    if (this.gameState.timerInterval) {
      clearInterval(this.gameState.timerInterval);
      this.gameState.timerInterval = null;
    }
    
    if (this.gameState.nextWordTimeout) {
      clearTimeout(this.gameState.nextWordTimeout);
      this.gameState.nextWordTimeout = null;
    }

    this.saveGameRecord();
    this.showResultScreen();
  }

  endBattleGame() {
    this.gameState.isPlaying = false;
    this.stopPolling();
    
    if (this.gameState.timerInterval) {
      clearInterval(this.gameState.timerInterval);
      this.gameState.timerInterval = null;
    }

    this.showBattleResultScreen();
  }

  async nextWord() {
    if (!this.gameState.isPlaying) return;

    this.elements.wordInput.value = '';
    this.elements.feedback.style.display = 'none';
    this.elements.submitBtn.disabled = false;

    const newWord = this.getRandomWord();
    
    if (!newWord) {
      this.endGame();
      return;
    }

    this.gameState.currentWord = newWord;
    this.gameState.usedWords.push(newWord.english);

    await this.saveExtractedWord(newWord);

    this.elements.chineseMeaning.textContent = newWord.chinese;
    this.showLetterBoxes(newWord.english.length);
    
    this.elements.wordInput.focus();
  }

  nextBattleWord() {
    if (!this.gameState.isPlaying) return;

    this.elements.wordInput.value = '';
    this.elements.feedback.style.display = 'none';
    this.elements.submitBtn.disabled = false;

    const newWord = this.getWordByIndex(this.battleState.currentWordIndex);

    this.gameState.currentWord = newWord;

    this.elements.chineseMeaning.textContent = newWord.chinese;
    this.showLetterBoxes(newWord.english.length);
    
    this.elements.wordInput.focus();
  }

  showLetterBoxes(length) {
    this.elements.letterBoxes.innerHTML = '';
    
    for (let i = 0; i < length; i++) {
      const box = document.createElement('div');
      box.className = 'letter-box';
      box.style.animationDelay = `${i * 0.1}s`;
      this.elements.letterBoxes.appendChild(box);
    }
  }

  normalizeString(str) {
    if (!str) return '';
    return str
      .toString()
      .trim()
      .replace(/[\uFF01-\uFF5E]/g, function(ch) {
        return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
      })
      .toLocaleLowerCase();
  }

  submitAnswer() {
    if (!this.gameState.isPlaying || !this.gameState.currentWord) return;

    const userAnswer = this.normalizeString(this.elements.wordInput.value);
    const correctAnswer = this.normalizeString(this.gameState.currentWord.english);

    this.gameState.totalCount++;

    if (userAnswer === correctAnswer && userAnswer !== '') {
      this.handleCorrectAnswer();
    } else {
      this.handleWrongAnswer();
    }

    this.updateUI();
  }

  handleCorrectAnswer() {
    this.gameState.correctCount++;
    this.gameState.score += this.gameState.currentWord.english.length * 10;

    this.playSound('correct');
    this.elements.feedback.textContent = '正确！太棒了！';
    this.elements.feedback.className = 'feedback correct';

    const boxes = this.elements.letterBoxes.querySelectorAll('.letter-box');
    const letters = this.gameState.currentWord.english.split('');
    
    boxes.forEach((box, index) => {
      box.textContent = letters[index];
      box.classList.add('correct');
    });

    this.elements.submitBtn.disabled = true;
    
    if (this.gameState.useErrorWords) {
      this.saveErrorWord(this.gameState.currentWord, 'reduce');
    }

    if (this.gameState.isBattleMode) {
      this.submitBattleAnswer(true);
    } else {
      if (this.gameState.nextWordTimeout) {
        clearTimeout(this.gameState.nextWordTimeout);
      }
      this.gameState.nextWordTimeout = setTimeout(() => this.nextWord(), 1000);
    }
  }

  handleWrongAnswer() {
    this.playSound('wrong');
    this.elements.feedback.textContent = `错误！正确答案是: ${this.gameState.currentWord.english}`;
    this.elements.feedback.className = 'feedback wrong';

    const boxes = this.elements.letterBoxes.querySelectorAll('.letter-box');
    const letters = this.gameState.currentWord.english.split('');
    
    boxes.forEach((box, index) => {
      box.textContent = letters[index];
      box.classList.add('wrong');
    });

    this.elements.submitBtn.disabled = true;
    
    this.saveErrorWord(this.gameState.currentWord, 'add');

    if (this.gameState.isBattleMode) {
      this.submitBattleAnswer(false);
    } else {
      if (this.gameState.nextWordTimeout) {
        clearTimeout(this.gameState.nextWordTimeout);
      }
      this.gameState.nextWordTimeout = setTimeout(() => this.nextWord(), 2000);
    }
  }

  async submitBattleAnswer(correct) {
    try {
      const response = await fetch(`${this.API_BASE}/api/rooms/${this.battleState.roomId}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          playerId: this.battleState.playerId,
          wordIndex: this.battleState.currentWordIndex,
          correct: correct,
          word: this.gameState.currentWord.english
        })
      });

      const data = await response.json();
      
      if (data.success) {
        this.battleState.currentWordIndex++;
        this.battleState.lastWordIndex = data.room.wordIndex;
        
        setTimeout(() => {
          if (this.gameState.isPlaying) {
            this.nextBattleWord();
          }
        }, correct ? 1000 : 2000);
      }
    } catch (error) {
      console.log('提交答案失败:', error);
    }
  }

  updateUI() {
    this.elements.scoreValue.textContent = this.gameState.score;
    this.elements.correctCount.textContent = this.gameState.correctCount;
    this.elements.totalCount.textContent = this.gameState.totalCount;
  }

  updateBattleUI() {
    this.elements.myBattleScore.textContent = this.gameState.score;
  }

  async createRoom() {
    const playerName = prompt('请输入你的名字:', this.battleState.playerName) || '玩家';
    this.battleState.playerName = playerName;

    try {
      const response = await fetch(`${this.API_BASE}/api/rooms/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          playerName: playerName,
          vocabulary: this.gameState.selectedVocabulary
        })
      });

      const data = await response.json();
      
      if (data.success) {
        this.battleState.roomId = data.room.id;
        this.battleState.playerId = data.playerId;
        this.battleState.isHost = true;
        
        this.elements.waitingRoomCode.textContent = this.battleState.roomId;
        this.elements.roomVocabName.textContent = this.vocabularyNames[this.gameState.selectedVocabulary];
        this.elements.player1Name.textContent = playerName;
        this.elements.player2Name.textContent = '等待加入...';
        
        this.updatePlayerReadyStatus(0, false);
        this.updatePlayerReadyStatus(1, false);
        
        this.showWaitingScreen();
        this.startPolling();
      } else {
        alert(data.error || '创建房间失败');
      }
    } catch (error) {
      console.log('创建房间失败:', error);
      alert('无法连接到服务器，请稍后重试');
    }
  }

  async joinRoom() {
    const roomCode = this.elements.roomCodeInput.value.trim().toUpperCase();
    
    if (!roomCode || roomCode.length !== 6) {
      alert('请输入正确的6位房间号');
      return;
    }

    const playerName = prompt('请输入你的名字:', this.battleState.playerName) || '玩家';
    this.battleState.playerName = playerName;

    try {
      const response = await fetch(`${this.API_BASE}/api/rooms/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          roomId: roomCode,
          playerName: playerName
        })
      });

      const data = await response.json();
      
      if (data.success) {
        this.battleState.roomId = data.room.id;
        this.battleState.playerId = data.playerId;
        this.battleState.isHost = false;
        
        this.elements.waitingRoomCode.textContent = this.battleState.roomId;
        this.elements.roomVocabName.textContent = this.vocabularyNames[data.room.vocabulary];
        this.gameState.selectedVocabulary = data.room.vocabulary;
        
        this.updateRoomPlayers(data.room.players);
        
        this.showWaitingScreen();
        this.startPolling();
      } else {
        alert(data.error || '加入房间失败');
      }
    } catch (error) {
      console.log('加入房间失败:', error);
      alert('无法连接到服务器，请稍后重试');
    }
  }

  async leaveRoom() {
    this.stopPolling();
    
    if (this.battleState.roomId) {
      try {
        await fetch(`${this.API_BASE}/api/rooms/${this.battleState.roomId}/leave`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            playerId: this.battleState.playerId
          })
        });
      } catch (error) {
        console.log('离开房间失败:', error);
      }
    }

    this.battleState.roomId = null;
    this.battleState.playerId = null;
    this.battleState.isHost = false;
    this.battleState.isReady = false;
    
    this.showRoomScreen();
  }

  async toggleReady() {
    this.battleState.isReady = !this.battleState.isReady;
    
    this.elements.readyBtn.textContent = this.battleState.isReady ? '取消准备' : '准备';
    this.elements.readyBtn.classList.toggle('cancel', this.battleState.isReady);

    try {
      const response = await fetch(`${this.API_BASE}/api/rooms/${this.battleState.roomId}/ready`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          playerId: this.battleState.playerId,
          ready: this.battleState.isReady
        })
      });

      const data = await response.json();
      
      if (data.success && data.room.status === 'playing') {
        this.battleState.startTime = data.room.startTime || Date.now();
        this.startBattleGame();
      }
    } catch (error) {
      console.log('准备状态更新失败:', error);
    }
  }

  updateRoomPlayers(players) {
    if (players.length >= 1) {
      const p1 = players[0];
      this.elements.player1Name.textContent = p1.name;
      this.updatePlayerReadyStatus(0, p1.ready);
    }
    
    if (players.length >= 2) {
      const p2 = players[1];
      this.elements.player2Name.textContent = p2.name;
      this.updatePlayerReadyStatus(1, p2.ready);
    } else {
      this.elements.player2Name.textContent = '等待加入...';
      this.updatePlayerReadyStatus(1, false);
    }

    const allReady = players.length === 2 && players.every(p => p.ready);
    if (allReady) {
      this.elements.waitingHint.textContent = '游戏即将开始...';
    } else if (players.length < 2) {
      this.elements.waitingHint.textContent = '等待其他玩家加入...';
    } else {
      this.elements.waitingHint.textContent = '等待其他玩家准备...';
    }

    const opponent = players.find(p => p.id !== this.battleState.playerId);
    if (opponent) {
      this.elements.opponentName.textContent = opponent.name;
    }
  }

  updatePlayerReadyStatus(playerIndex, ready) {
    const statusElements = [
      this.elements.player1ReadyStatus,
      this.elements.player2ReadyStatus
    ];
    const playerElements = [
      this.elements.player1Status,
      this.elements.player2Status
    ];

    if (statusElements[playerIndex]) {
      statusElements[playerIndex].textContent = ready ? '已准备' : '未准备';
      statusElements[playerIndex].classList.toggle('ready', ready);
    }
    
    if (playerElements[playerIndex]) {
      playerElements[playerIndex].classList.toggle('ready', ready);
    }
  }

  startPolling() {
    this.stopPolling();
    
    this.pollRoom();
    this.battleState.pollInterval = setInterval(() => {
      this.pollRoom();
    }, 1000);
  }

  stopPolling() {
    if (this.battleState.pollInterval) {
      clearInterval(this.battleState.pollInterval);
      this.battleState.pollInterval = null;
    }
  }

  async pollRoom() {
    if (!this.battleState.roomId) return;

    try {
      const response = await fetch(
        `${this.API_BASE}/api/rooms/${this.battleState.roomId}/poll?lastStatus=${this.battleState.lastStatus || ''}&lastWordIndex=${this.battleState.lastWordIndex}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      const data = await response.json();
      
      if (data.success) {
        const room = data.room;
        this.battleState.lastStatus = room.status;
        this.battleState.lastRoom = room;

        if (room.status === 'waiting') {
          this.updateRoomPlayers(room.players);
        } else if (room.status === 'playing') {
          if (!this.gameState.isPlaying) {
            this.battleState.startTime = room.startTime || Date.now();
            this.startBattleGame();
          }
          
          const opponentPlayer = room.players.find(p => p.id !== this.battleState.playerId);
          if (opponentPlayer) {
            this.battleState.opponentScore = opponentPlayer.score;
            this.elements.opponentScore.textContent = opponentPlayer.score;
          }
        } else if (room.status === 'finished') {
          this.battleState.lastRoom = room;
          this.endBattleGame();
        }
      }
    } catch (error) {
      console.log('轮询失败:', error);
    }
  }

  initAudio() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
  }

  playSound(type) {
    this.initAudio();
    
    if (type === 'correct') {
      this.playCorrectSound();
    } else if (type === 'wrong') {
      this.playWrongSound();
    }
  }

  playCorrectSound() {
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.frequency.setValueAtTime(523.25, this.audioContext.currentTime);
    oscillator.frequency.setValueAtTime(659.25, this.audioContext.currentTime + 0.1);
    oscillator.frequency.setValueAtTime(783.99, this.audioContext.currentTime + 0.2);

    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 0.3);
  }

  playWrongSound() {
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.frequency.setValueAtTime(200, this.audioContext.currentTime);
    oscillator.frequency.setValueAtTime(150, this.audioContext.currentTime + 0.1);

    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);

    oscillator.type = 'sawtooth';
    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 0.2);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new WordSprintGame();
});
