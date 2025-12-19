// 游戏状态管理
const GameState = {
    currentUser: null,
    currentLevel: 1,
    currentGame: 'minesweeper', // 'minesweeper' 或 'sudoku'
    gameActive: false,
    timer: null,
    timeElapsed: 0,
    board: [],
    revealedCount: 0,
    flagCount: 0,
    // 数独相关
    sudokuSolution: [],
    sudokuPuzzle: [],
    selectedCell: null,
    errorCount: 0
};

// 关卡配置
const LEVELS = {
    1: { rows: 8, cols: 8, mines: 10, name: "新手训练" },
    2: { rows: 12, cols: 12, mines: 20, name: "进阶挑战" },
    3: { rows: 16, cols: 16, mines: 40, name: "专家模式" },
    4: { rows: 20, cols: 20, mines: 80, name: "地狱难度" }
};

// 数独配置
const SUDOKU_LEVELS = {
    1: { size: 4, boxSize: 2, removeCount: 6, name: "新手训练" },
    2: { size: 6, boxSize: 2, removeCount: 15, name: "标准模式" },
    3: { size: 9, boxSize: 3, removeCount: 40, name: "经典数独" },
    4: { size: 9, boxSize: 3, removeCount: 55, name: "地狱难度" }
};

// 本地存储管理
const Storage = {
    getUsers() {
        const users = localStorage.getItem('minesweeper_users');
        return users ? JSON.parse(users) : [];
    },
    
    saveUser(user) {
        const users = this.getUsers();
        users.push(user);
        localStorage.setItem('minesweeper_users', JSON.stringify(users));
    },
    
    findUser(name, password) {
        const users = this.getUsers();
        return users.find(u => u.name === name && u.password === password);
    },
    
    userExists(name) {
        const users = this.getUsers();
        return users.some(u => u.name === name);
    }
};

// 页面切换
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(pageId).classList.add('active');
}

// 登录/注册功能
document.addEventListener('DOMContentLoaded', function() {
    initializeAuth();
    initializeLevelSelection();
    initializeGameControls();
    initializeGameModeSwitch();
});

function initializeAuth() {
    // 标签切换
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const tab = this.dataset.tab;
            
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
            document.getElementById(tab + 'Form').classList.add('active');
            
            // 清空错误信息
            document.getElementById('loginError').textContent = '';
            document.getElementById('registerError').textContent = '';
        });
    });
    
    // 登录表单
    document.getElementById('loginForm').addEventListener('submit', function(e) {
        e.preventDefault();
        const name = document.getElementById('loginName').value.trim();
        const password = document.getElementById('loginPassword').value;
        const errorMsg = document.getElementById('loginError');
        
        if (!name || !password) {
            errorMsg.textContent = '请填写所有字段';
            return;
        }
        
        const user = Storage.findUser(name, password);
        if (user) {
            GameState.currentUser = user;
            showLoadingScreen();
        } else {
            errorMsg.textContent = '用户名或密码错误';
        }
    });
    
    // 注册表单
    document.getElementById('registerForm').addEventListener('submit', function(e) {
        e.preventDefault();
        const name = document.getElementById('registerName').value.trim();
        const age = document.getElementById('registerAge').value;
        const password = document.getElementById('registerPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const errorMsg = document.getElementById('registerError');
        
        if (!name || !age || !password || !confirmPassword) {
            errorMsg.textContent = '请填写所有字段';
            return;
        }
        
        if (password !== confirmPassword) {
            errorMsg.textContent = '两次输入的密码不一致';
            return;
        }
        
        if (Storage.userExists(name)) {
            errorMsg.textContent = '该用户名已被注册';
            return;
        }
        
        const user = { name, age: parseInt(age), password };
        Storage.saveUser(user);
        GameState.currentUser = user;
        
        errorMsg.style.color = '#39ff14';
        errorMsg.textContent = '注册成功!正在进入游戏...';
        
        setTimeout(() => {
            showLoadingScreen();
        }, 1000);
    });
}

// 加载页面
function showLoadingScreen() {
    showPage('loadingPage');
    
    setTimeout(() => {
        showPage('levelSelectPage');
        document.getElementById('playerName').textContent = GameState.currentUser.name;
    }, 2000);
}

// 关卡选择
function initializeLevelSelection() {
    document.querySelectorAll('.level-card').forEach(card => {
        card.addEventListener('click', function() {
            const level = parseInt(this.dataset.level);
            const game = this.dataset.game;
            GameState.currentLevel = level;
            GameState.currentGame = game;
            
            if (game === 'minesweeper') {
                startGame(level);
            } else if (game === 'sudoku') {
                startSudoku(level);
            }
        });
    });
    
    document.getElementById('logoutBtn').addEventListener('click', function() {
        GameState.currentUser = null;
        showPage('loginPage');
        // 重置表单
        document.getElementById('loginForm').reset();
        document.getElementById('registerForm').reset();
        document.getElementById('loginError').textContent = '';
        document.getElementById('registerError').textContent = '';
    });
}

// 游戏模式切换
function initializeGameModeSwitch() {
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const mode = this.dataset.mode;
            
            document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            if (mode === 'minesweeper') {
                document.getElementById('minesweeperLevels').style.display = 'grid';
                document.getElementById('sudokuLevels').style.display = 'none';
            } else if (mode === 'sudoku') {
                document.getElementById('minesweeperLevels').style.display = 'none';
                document.getElementById('sudokuLevels').style.display = 'grid';
            }
        });
    });
}

// 游戏控制
function initializeGameControls() {
    // 暂停按钮
    document.getElementById('pauseBtn').addEventListener('click', function() {
        pauseGame();
    });
    
    // 继续游戏
    document.getElementById('resumeBtn').addEventListener('click', function() {
        resumeGame();
    });
    
    // 重新开始
    document.getElementById('restartBtn').addEventListener('click', function() {
        closeModal('pauseModal');
        if (GameState.currentGame === 'sudoku') {
            startSudoku(GameState.currentLevel);
        } else {
            startGame(GameState.currentLevel);
        }
    });
    
    // 返回主页按钮们
    document.getElementById('backToLevelsBtn').addEventListener('click', backToLevels);
    document.getElementById('backToLevelsBtn2').addEventListener('click', backToLevels);
    document.getElementById('backToLevelsBtn3').addEventListener('click', backToLevels);
    
    // 再来一次
    document.getElementById('retryBtn').addEventListener('click', function() {
        closeModal('gameOverModal');
        if (GameState.currentGame === 'sudoku') {
            startSudoku(GameState.currentLevel);
        } else {
            startGame(GameState.currentLevel);
        }
    });
}

function backToLevels() {
    closeModal('pauseModal');
    closeModal('gameOverModal');
    closeModal('winModal');
    stopTimer();
    document.getElementById('gameBoard').style.filter = 'none';
    document.getElementById('sudokuBoard').style.filter = 'none';
    document.removeEventListener('keydown', handleSudokuKeypress);
    showPage('levelSelectPage');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

// 开始游戏
function startGame(level) {
    const config = LEVELS[level];
    GameState.gameActive = true;
    GameState.timeElapsed = 0;
    GameState.revealedCount = 0;
    GameState.flagCount = 0;
    
    // 更新UI
    document.getElementById('gameMode').textContent = '扫雷';
    document.getElementById('currentLevel').textContent = level;
    document.getElementById('mineCount').textContent = config.mines;
    document.getElementById('timeCount').textContent = 0;
    
    // 显示/隐藏对应元素
    document.getElementById('mineCountItem').style.display = 'block';
    document.getElementById('errorCountItem').style.display = 'none';
    document.getElementById('gameBoard').style.display = 'grid';
    document.getElementById('sudokuBoard').style.display = 'none';
    
    // 创建棋盘
    createBoard(config);
    
    // 移除模糊效果
    document.getElementById('gameBoard').style.filter = 'none';
    
    // 开始计时
    startTimer();
    
    showPage('gamePage');
}

// 创建棋盘
function createBoard(config) {
    const board = document.getElementById('gameBoard');
    board.innerHTML = '';
    board.style.gridTemplateColumns = `repeat(${config.cols}, 45px)`;
    
    // 初始化棋盘数据
    GameState.board = Array(config.rows).fill(null).map(() => 
        Array(config.cols).fill(null).map(() => ({
            isMine: false,
            isRevealed: false,
            isFlagged: false,
            adjacentMines: 0
        }))
    );
    
    // 随机放置地雷
    let minesPlaced = 0;
    while (minesPlaced < config.mines) {
        const row = Math.floor(Math.random() * config.rows);
        const col = Math.floor(Math.random() * config.cols);
        
        if (!GameState.board[row][col].isMine) {
            GameState.board[row][col].isMine = true;
            minesPlaced++;
        }
    }
    
    // 计算相邻地雷数
    for (let row = 0; row < config.rows; row++) {
        for (let col = 0; col < config.cols; col++) {
            if (!GameState.board[row][col].isMine) {
                GameState.board[row][col].adjacentMines = countAdjacentMines(row, col, config);
            }
        }
    }
    
    // 创建DOM元素
    for (let row = 0; row < config.rows; row++) {
        for (let col = 0; col < config.cols; col++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.row = row;
            cell.dataset.col = col;
            
            // 左键点击
            cell.addEventListener('click', function() {
                handleCellClick(row, col);
            });
            
            // 右键标记
            cell.addEventListener('contextmenu', function(e) {
                e.preventDefault();
                handleCellFlag(row, col);
            });
            
            board.appendChild(cell);
        }
    }
}

// 计算相邻地雷数
function countAdjacentMines(row, col, config) {
    let count = 0;
    for (let r = row - 1; r <= row + 1; r++) {
        for (let c = col - 1; c <= col + 1; c++) {
            if (r >= 0 && r < config.rows && c >= 0 && c < config.cols) {
                if (GameState.board[r][c].isMine) {
                    count++;
                }
            }
        }
    }
    return count;
}

// 处理单元格点击
function handleCellClick(row, col) {
    if (!GameState.gameActive) return;
    
    const cell = GameState.board[row][col];
    if (cell.isRevealed || cell.isFlagged) return;
    
    const cellElement = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
    
    if (cell.isMine) {
        // 踩到地雷
        revealAllMines();
        cellElement.classList.add('mine');
        cellElement.textContent = '💣';
        gameOver(false);
    } else {
        // 安全区域
        revealCell(row, col);
        checkWin();
    }
}

// 揭示单元格
function revealCell(row, col) {
    const config = LEVELS[GameState.currentLevel];
    
    if (row < 0 || row >= config.rows || col < 0 || col >= config.cols) return;
    
    const cell = GameState.board[row][col];
    if (cell.isRevealed || cell.isFlagged || cell.isMine) return;
    
    cell.isRevealed = true;
    GameState.revealedCount++;
    
    const cellElement = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
    cellElement.classList.add('revealed');
    
    if (cell.adjacentMines > 0) {
        cellElement.textContent = cell.adjacentMines;
        cellElement.dataset.count = cell.adjacentMines;
    } else {
        // 自动揭示周围的空白格
        for (let r = row - 1; r <= row + 1; r++) {
            for (let c = col - 1; c <= col + 1; c++) {
                revealCell(r, c);
            }
        }
    }
}

// 处理标记
function handleCellFlag(row, col) {
    if (!GameState.gameActive) return;
    
    const cell = GameState.board[row][col];
    if (cell.isRevealed) return;
    
    const cellElement = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
    const config = LEVELS[GameState.currentLevel];
    
    if (cell.isFlagged) {
        cell.isFlagged = false;
        cellElement.classList.remove('flagged');
        GameState.flagCount--;
    } else {
        cell.isFlagged = true;
        cellElement.classList.add('flagged');
        GameState.flagCount++;
    }
    
    document.getElementById('mineCount').textContent = config.mines - GameState.flagCount;
}

// 揭示所有地雷
function revealAllMines() {
    const config = LEVELS[GameState.currentLevel];
    
    for (let row = 0; row < config.rows; row++) {
        for (let col = 0; col < config.cols; col++) {
            if (GameState.board[row][col].isMine) {
                const cellElement = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
                cellElement.classList.add('revealed', 'mine');
                cellElement.textContent = '💣';
            }
        }
    }
}

// 检查胜利
function checkWin() {
    const config = LEVELS[GameState.currentLevel];
    const totalCells = config.rows * config.cols;
    const safeCells = totalCells - config.mines;
    
    if (GameState.revealedCount === safeCells) {
        gameOver(true);
    }
}

// 游戏结束
function gameOver(won) {
    GameState.gameActive = false;
    stopTimer();
    
    if (won) {
        document.getElementById('winTime').textContent = GameState.timeElapsed;
        document.getElementById('winLevel').textContent = GameState.currentLevel;
        openModal('winModal');
        
        // 如果是最后一关,隐藏下一关按钮
        if (!LEVELS[GameState.currentLevel + 1]) {
            document.getElementById('nextLevelBtn').style.display = 'none';
        } else {
            document.getElementById('nextLevelBtn').style.display = 'block';
        }
    } else {
        document.getElementById('failTime').textContent = GameState.timeElapsed;
        openModal('gameOverModal');
    }
}

// 计时器
function startTimer() {
    GameState.timeElapsed = 0;
    GameState.timer = setInterval(() => {
        GameState.timeElapsed++;
        document.getElementById('timeCount').textContent = GameState.timeElapsed;
    }, 1000);
}

function stopTimer() {
    if (GameState.timer) {
        clearInterval(GameState.timer);
        GameState.timer = null;
    }
}

// 暂停/恢复游戏
function pauseGame() {
    if (!GameState.gameActive) return;
    
    GameState.gameActive = false;
    stopTimer();
    openModal('pauseModal');
    
    // 隐藏对应棋盘
    if (GameState.currentGame === 'sudoku') {
        document.getElementById('sudokuBoard').style.filter = 'blur(10px)';
    } else {
        document.getElementById('gameBoard').style.filter = 'blur(10px)';
    }
}

function resumeGame() {
    GameState.gameActive = true;
    startTimer();
    closeModal('pauseModal');
    
    // 显示对应棋盘
    if (GameState.currentGame === 'sudoku') {
        document.getElementById('sudokuBoard').style.filter = 'none';
    } else {
        document.getElementById('gameBoard').style.filter = 'none';
    }
}

// 添加一些音效提示(可选)
function playSound(type) {
    // 可以在这里添加音效
    // 例如: 点击声、爆炸声、胜利声等
}

// ==================== 数独游戏逻辑 ====================

// 开始数独游戏
function startSudoku(level) {
    const config = SUDOKU_LEVELS[level];
    GameState.gameActive = true;
    GameState.timeElapsed = 0;
    GameState.errorCount = 0;
    GameState.selectedCell = null;
    
    // 更新UI
    document.getElementById('gameMode').textContent = '数独';
    document.getElementById('currentLevel').textContent = level;
    document.getElementById('errorCount').textContent = 0;
    document.getElementById('timeCount').textContent = 0;
    
    // 显示/隐藏对应元素
    document.getElementById('mineCountItem').style.display = 'none';
    document.getElementById('errorCountItem').style.display = 'block';
    document.getElementById('gameBoard').style.display = 'none';
    document.getElementById('sudokuBoard').style.display = 'grid';
    
    // 移除模糊效果
    document.getElementById('sudokuBoard').style.filter = 'none';
    
    // 生成数独
    generateSudoku(config);
    
    // 开始计时
    startTimer();
    
    showPage('gamePage');
}

// 生成数独谜题
function generateSudoku(config) {
    const size = config.size;
    const boxSize = config.boxSize;
    
    // 生成完整的数独解答
    GameState.sudokuSolution = createEmptyGrid(size);
    fillSudoku(GameState.sudokuSolution, size, boxSize);
    
    // 复制解答作为谜题,然后移除一些数字
    GameState.sudokuPuzzle = GameState.sudokuSolution.map(row => [...row]);
    removeCells(GameState.sudokuPuzzle, config.removeCount, size);
    
    // 创建数独棋盘
    createSudokuBoard(config);
    
    // 添加键盘事件
    document.addEventListener('keydown', handleSudokuKeypress);
}

// 创建空网格
function createEmptyGrid(size) {
    return Array(size).fill(null).map(() => Array(size).fill(0));
}

// 填充数独(回溯算法)
function fillSudoku(grid, size, boxSize) {
    const numbers = Array.from({length: size}, (_, i) => i + 1);
    
    for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
            if (grid[row][col] === 0) {
                shuffleArray(numbers);
                
                for (let num of numbers) {
                    if (isValidSudoku(grid, row, col, num, size, boxSize)) {
                        grid[row][col] = num;
                        
                        if (fillSudoku(grid, size, boxSize)) {
                            return true;
                        }
                        
                        grid[row][col] = 0;
                    }
                }
                
                return false;
            }
        }
    }
    
    return true;
}

// 检查数字是否有效
function isValidSudoku(grid, row, col, num, size, boxSize) {
    // 检查行
    for (let c = 0; c < size; c++) {
        if (grid[row][c] === num) return false;
    }
    
    // 检查列
    for (let r = 0; r < size; r++) {
        if (grid[r][col] === num) return false;
    }
    
    // 检查宫格
    const boxRow = Math.floor(row / boxSize) * boxSize;
    const boxCol = Math.floor(col / boxSize) * boxSize;
    
    for (let r = boxRow; r < boxRow + boxSize; r++) {
        for (let c = boxCol; c < boxCol + boxSize; c++) {
            if (grid[r][c] === num) return false;
        }
    }
    
    return true;
}

// 打乱数组
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

// 移除单元格
function removeCells(grid, count, size) {
    let removed = 0;
    
    while (removed < count) {
        const row = Math.floor(Math.random() * size);
        const col = Math.floor(Math.random() * size);
        
        if (grid[row][col] !== 0) {
            grid[row][col] = 0;
            removed++;
        }
    }
}

// 创建数独棋盘DOM
function createSudokuBoard(config) {
    const board = document.getElementById('sudokuBoard');
    board.innerHTML = '';
    
    const size = config.size;
    const boxSize = config.boxSize;
    
    board.style.gridTemplateColumns = `repeat(${size}, 60px)`;
    
    for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
            const cell = document.createElement('div');
            cell.className = 'sudoku-cell';
            cell.dataset.row = row;
            cell.dataset.col = col;
            
            const value = GameState.sudokuPuzzle[row][col];
            
            if (value !== 0) {
                cell.textContent = value;
                cell.classList.add('given');
            }
            
            // 添加粗边框
            if ((col + 1) % boxSize === 0 && col < size - 1) {
                cell.classList.add('thick-border-right');
            }
            if ((row + 1) % boxSize === 0 && row < size - 1) {
                cell.classList.add('thick-border-bottom');
            }
            
            // 点击选择单元格
            cell.addEventListener('click', function() {
                if (!this.classList.contains('given') && GameState.gameActive) {
                    selectSudokuCell(row, col);
                }
            });
            
            board.appendChild(cell);
        }
    }
}

// 选择单元格
function selectSudokuCell(row, col) {
    // 移除之前的选中状态
    document.querySelectorAll('.sudoku-cell').forEach(c => {
        c.classList.remove('selected');
    });
    
    // 选中当前单元格
    const cell = document.querySelector(`.sudoku-cell[data-row="${row}"][data-col="${col}"]`);
    cell.classList.add('selected');
    GameState.selectedCell = { row, col };
}

// 处理键盘输入
function handleSudokuKeypress(e) {
    if (!GameState.gameActive || !GameState.selectedCell) return;
    
    const key = e.key;
    const { row, col } = GameState.selectedCell;
    const size = SUDOKU_LEVELS[GameState.currentLevel].size;
    
    // 数字键
    if (key >= '1' && key <= '9') {
        const num = parseInt(key);
        if (num <= size) {
            placeSudokuNumber(row, col, num);
        }
    }
    
    // 删除键
    if (key === 'Backspace' || key === 'Delete' || key === '0') {
        placeSudokuNumber(row, col, 0);
    }
    
    // 方向键
    if (key === 'ArrowUp' && row > 0) selectSudokuCell(row - 1, col);
    if (key === 'ArrowDown' && row < size - 1) selectSudokuCell(row + 1, col);
    if (key === 'ArrowLeft' && col > 0) selectSudokuCell(row, col - 1);
    if (key === 'ArrowRight' && col < size - 1) selectSudokuCell(row, col + 1);
}

// 放置数字
function placeSudokuNumber(row, col, num) {
    const cell = document.querySelector(`.sudoku-cell[data-row="${row}"][data-col="${col}"]`);
    
    if (num === 0) {
        cell.textContent = '';
        GameState.sudokuPuzzle[row][col] = 0;
        cell.classList.remove('wrong', 'correct');
        return;
    }
    
    GameState.sudokuPuzzle[row][col] = num;
    cell.textContent = num;
    
    // 检查答案
    if (num === GameState.sudokuSolution[row][col]) {
        cell.classList.remove('wrong');
        cell.classList.add('correct');
        checkSudokuWin();
    } else {
        cell.classList.remove('correct');
        cell.classList.add('wrong');
        GameState.errorCount++;
        document.getElementById('errorCount').textContent = GameState.errorCount;
    }
}

// 检查数独是否完成
function checkSudokuWin() {
    const size = SUDOKU_LEVELS[GameState.currentLevel].size;
    
    for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
            if (GameState.sudokuPuzzle[row][col] !== GameState.sudokuSolution[row][col]) {
                return;
            }
        }
    }
    
    // 所有格子都正确,游戏胜利
    gameOver(true);
}

// 修改下一关按钮逻辑
const originalNextLevelBtn = document.getElementById('nextLevelBtn');
originalNextLevelBtn.addEventListener('click', function() {
    closeModal('winModal');
    const nextLevel = GameState.currentLevel + 1;
    const levelsConfig = GameState.currentGame === 'sudoku' ? SUDOKU_LEVELS : LEVELS;
    
    if (levelsConfig[nextLevel]) {
        GameState.currentLevel = nextLevel;
        if (GameState.currentGame === 'sudoku') {
            startSudoku(nextLevel);
        } else {
            startGame(nextLevel);
        }
    } else {
        alert('恭喜你完成了所有关卡!');
        backToLevels();
    }
});