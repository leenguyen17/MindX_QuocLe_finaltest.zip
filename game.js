// ============================================================
// GAME XẾP HÌNH - Sliding Puzzle
// ============================================================

// --- CẤU HÌNH ---
const COLS = 4;           // Số cột
const ROWS = 3;           // Số hàng
const TOTAL = COLS * ROWS; // Tổng số ô (12)
const SHUFFLE_COUNT = 100; // Số lần xáo trộn

// --- MÀU SẮC CHO TỪNG Ô (Tailwind classes) ---
// Mỗi ô số từ 1-11 sẽ có 1 cặp màu nền + màu chữ
const TILE_COLORS = [
    null, // index 0 không dùng
    { bg: 'bg-green-100',   text: 'text-green-500' },   // 1
    { bg: 'bg-red-100',     text: 'text-red-500' },     // 2
    { bg: 'bg-blue-100',    text: 'text-blue-500' },    // 3
    { bg: 'bg-purple-100',  text: 'text-purple-500' },  // 4
    { bg: 'bg-yellow-100',  text: 'text-yellow-500' },  // 5
    { bg: 'bg-pink-100',    text: 'text-pink-500' },    // 6
    { bg: 'bg-indigo-100',  text: 'text-indigo-500' },  // 7
    { bg: 'bg-gray-100',    text: 'text-gray-500' },    // 8
    { bg: 'bg-emerald-100', text: 'text-emerald-500' }, // 9
    { bg: 'bg-amber-100',   text: 'text-amber-500' },   // 10
    { bg: 'bg-lime-100',    text: 'text-lime-500' },    // 11
];

// --- TRẠNG THÁI GAME ---
// board[i] = số hiển thị tại vị trí i (0 = ô đen/trống)
// Trạng thái ban đầu: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0]
let board = [];
let emptyIndex = TOTAL - 1; // Vị trí ô đen (ban đầu ở cuối)
let isPlaying = false;       // Game đang chơi hay chưa
let timerInterval = null;    // ID của setInterval
let seconds = 0;             // Số giây đã chơi
let moveCount = 0;           // Số bước đi
let gameHistory = [];        // Lịch sử các lượt chơi

// --- LẤY CÁC ELEMENT ---
const gameBoard = document.getElementById('gameBoard');
const startBtn = document.getElementById('startBtn');
const timerDisplay = document.getElementById('timer');
const winMessage = document.getElementById('winMessage');
const historyBody = document.getElementById('historyBody');

// ============================================================
// 1. KHỞI TẠO GAME BOARD
// ============================================================

/**
 * Khởi tạo bảng ban đầu: [1, 2, 3, ..., 11, 0]
 * 0 đại diện cho ô đen (trống)
 */
function initBoard() {
    board = [];
    for (let i = 1; i < TOTAL; i++) {
        board.push(i);
    }
    board.push(0); // Ô đen ở cuối
    emptyIndex = TOTAL - 1;
}

/**
 * Vẽ (render) toàn bộ game board lên giao diện
 * Duyệt qua từng vị trí, tạo thẻ div tương ứng
 */
function renderBoard() {
    gameBoard.innerHTML = '';
    for (let i = 0; i < TOTAL; i++) {
        const value = board[i];
        const tile = document.createElement('div');
        tile.classList.add('tile');

        if (value === 0) {
            // Ô đen (trống)
            tile.classList.add('bg-black');
        } else {
            // Ô có số → thêm màu nền + màu chữ
            const colors = TILE_COLORS[value];
            tile.classList.add(colors.bg, colors.text);
            tile.textContent = value;
        }
        gameBoard.appendChild(tile);
    }
}

// ============================================================
// 2. ĐỒNG HỒ ĐẾM GIỜ (0.5đ)
// ============================================================

/**
 * Bắt đầu đếm giờ từ 00:00
 * Mỗi giây tăng lên 1, cập nhật hiển thị MM:SS
 */
function startTimer() {
    seconds = 0;
    updateTimerDisplay();
    timerInterval = setInterval(function () {
        seconds++;
        updateTimerDisplay();
    }, 1000);
}

/**
 * Dừng đồng hồ
 */
function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
}

/**
 * Cập nhật hiển thị đồng hồ theo format MM:SS
 * Ví dụ: 65 giây → "01:05"
 */
function updateTimerDisplay() {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    // padStart(2, '0') để luôn hiện 2 chữ số: 5 → "05"
    timerDisplay.textContent =
        String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
}

// ============================================================
// 3. START GAME + XÁO TRỘN (0.5đ)
// ============================================================

/**
 * Xáo trộn bảng bằng cách thực hiện SHUFFLE_COUNT (100) lần
 * di chuyển ngẫu nhiên hợp lệ.
 *
 * Tại sao không dùng random sort? Vì sliding puzzle chỉ có 50%
 * trạng thái là giải được. Xáo bằng cách di chuyển đảm bảo
 * luôn có lời giải.
 */
function shuffleBoard() {
    for (let i = 0; i < SHUFFLE_COUNT; i++) {
        // Lấy danh sách các vị trí có thể swap với ô đen
        const neighbors = getValidNeighbors(emptyIndex);
        // Chọn ngẫu nhiên 1 vị trí
        const randomNeighbor = neighbors[Math.floor(Math.random() * neighbors.length)];
        // Hoán đổi
        swapTiles(emptyIndex, randomNeighbor);
    }
}

/**
 * Lấy danh sách các vị trí láng giềng hợp lệ của 1 ô
 * (trên, dưới, trái, phải - trong phạm vi bảng)
 */
function getValidNeighbors(index) {
    const neighbors = [];
    const row = Math.floor(index / COLS);
    const col = index % COLS;

    if (row > 0) neighbors.push(index - COLS); // Trên
    if (row < ROWS - 1) neighbors.push(index + COLS); // Dưới
    if (col > 0) neighbors.push(index - 1); // Trái
    if (col < COLS - 1) neighbors.push(index + 1); // Phải

    return neighbors;
}

/**
 * Hoán đổi 2 ô trên bảng
 */
function swapTiles(indexA, indexB) {
    const temp = board[indexA];
    board[indexA] = board[indexB];
    board[indexB] = temp;

    // Cập nhật vị trí ô đen
    if (board[indexA] === 0) emptyIndex = indexA;
    if (board[indexB] === 0) emptyIndex = indexB;
}

// ============================================================
// 4. DI CHUYỂN (2đ)
// ============================================================

/**
 * Xử lý di chuyển ô đen theo hướng.
 *
 * QUAN TRỌNG: Khi bấm phím "lên" (↑ hoặc W), ô đen di chuyển LÊN,
 * nghĩa là ô phía TRÊN sẽ swap xuống vị trí ô đen.
 *
 * @param {string} direction - 'up' | 'down' | 'left' | 'right'
 */
function moveTile(direction) {
    if (!isPlaying) return; // Chưa bắt đầu thì không cho di chuyển

    const row = Math.floor(emptyIndex / COLS);
    const col = emptyIndex % COLS;
    let targetIndex = -1;

    switch (direction) {
        case 'up':
            // Ô đen đi lên → swap với ô phía trên
            if (row > 0) targetIndex = emptyIndex - COLS;
            break;
        case 'down':
            // Ô đen đi xuống → swap với ô phía dưới
            if (row < ROWS - 1) targetIndex = emptyIndex + COLS;
            break;
        case 'left':
            // Ô đen đi trái → swap với ô bên trái
            if (col > 0) targetIndex = emptyIndex - 1;
            break;
        case 'right':
            // Ô đen đi phải → swap với ô bên phải
            if (col < COLS - 1) targetIndex = emptyIndex + 1;
            break;
    }

    // Kiểm tra biên: nếu targetIndex = -1 thì không di chuyển được
    if (targetIndex === -1) return;

    // Hoán đổi vị trí
    swapTiles(emptyIndex, targetIndex);
    moveCount++;
    renderBoard();

    // Kiểm tra thắng sau mỗi bước đi
    checkWin();
}

// ============================================================
// 5. KIỂM TRA THẮNG (2đ)
// ============================================================

/**
 * Kiểm tra người chơi đã thắng chưa.
 * Thắng khi: board = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0]
 */
function checkWin() {
    for (let i = 0; i < TOTAL - 1; i++) {
        if (board[i] !== i + 1) return; // Chưa đúng thứ tự
    }
    // Ô cuối phải là 0 (ô đen)
    if (board[TOTAL - 1] !== 0) return;

    // === THẮNG! ===
    isPlaying = false;
    stopTimer();

    // Hiển thị thông báo YOU WIN!
    winMessage.classList.remove('hidden');

    // Đổi nút thành "Chơi lại"
    startBtn.textContent = 'Chơi lại';
    startBtn.classList.remove('bg-red-500', 'hover:bg-red-600');
    startBtn.classList.add('bg-blue-500', 'hover:bg-blue-600');

    // Lưu vào lịch sử
    addHistory();
}

// ============================================================
// 6. LỊCH SỬ LƯỢT CHƠI (1đ)
// ============================================================

/**
 * Thêm 1 lượt chơi vào lịch sử
 */
function addHistory() {
    const timeString = timerDisplay.textContent;
    gameHistory.push({
        moves: moveCount,
        time: timeString,
    });
    renderHistory();
}

/**
 * Vẽ lại bảng lịch sử
 */
function renderHistory() {
    historyBody.innerHTML = '';
    for (let i = 0; i < gameHistory.length; i++) {
        const row = document.createElement('tr');
        row.innerHTML =
            '<td class="border border-gray-300 px-4 py-2 text-center">' + (i + 1) + '</td>' +
            '<td class="border border-gray-300 px-4 py-2 text-center">' + gameHistory[i].moves + '</td>' +
            '<td class="border border-gray-300 px-4 py-2 text-center">' + gameHistory[i].time + '</td>';
        historyBody.appendChild(row);
    }
}

// ============================================================
// 7. XỬ LÝ SỰ KIỆN
// ============================================================

/**
 * Sự kiện click nút Bắt đầu / Kết thúc / Chơi lại
 */
startBtn.addEventListener('click', function () {
    if (!isPlaying) {
        // === BẮT ĐẦU GAME ===
        isPlaying = true;
        moveCount = 0;

        // Ẩn thông báo thắng (nếu có)
        winMessage.classList.add('hidden');

        // Khởi tạo bảng mới → xáo trộn → vẽ
        initBoard();
        shuffleBoard();
        renderBoard();

        // Bắt đầu đếm giờ
        startTimer();

        // Đổi nút sang "Kết thúc"
        startBtn.textContent = 'Kết thúc';
        startBtn.classList.remove('bg-green-500', 'hover:bg-green-600',
                                   'bg-blue-500', 'hover:bg-blue-600');
        startBtn.classList.add('bg-red-500', 'hover:bg-red-600');

    } else {
        // === KẾT THÚC GAME (reset) ===
        isPlaying = false;
        stopTimer();

        // Reset đồng hồ
        seconds = 0;
        updateTimerDisplay();

        // Reset bảng về trạng thái ban đầu
        initBoard();
        renderBoard();

        // Đổi nút lại "Bắt đầu"
        startBtn.textContent = 'Bắt đầu';
        startBtn.classList.remove('bg-red-500', 'hover:bg-red-600');
        startBtn.classList.add('bg-green-500', 'hover:bg-green-600');
    }
});

/**
 * Sự kiện bấm phím: WASD hoặc mũi tên
 */
document.addEventListener('keydown', function (e) {
    switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            e.preventDefault();
            moveTile('up');
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            e.preventDefault();
            moveTile('down');
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            e.preventDefault();
            moveTile('left');
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            e.preventDefault();
            moveTile('right');
            break;
    }
});

// ============================================================
// 8. KHỞI CHẠY BAN ĐẦU
// ============================================================

// Khi trang load xong, vẽ bảng ở trạng thái mặc định
initBoard();
renderBoard();
