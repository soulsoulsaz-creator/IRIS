/*
    IRIS // FINAL ARCHIVE
    Complete rebuild

    Progression:

    1-5  Pac-Man
    6    Eye Boss
    7    Pressure Test
    8    Security Grid
    9    Memory
    10   Eye Hunt
    11   Final Archive

    No external libraries required.
*/

"use strict";

/* =========================================================
   GLOBAL GAME STATE
========================================================= */

const GAME = {
    stage: 0,
    timers: [],
    intervals: [],
    running: false,

    screens: [
        "intro",
        "pacman",
        "boss",
        "pressure",
        "security",
        "memory",
        "eyeHunt",
        "final"
    ]
};

function clearTimers() {
    GAME.timers.forEach(clearTimeout);
    GAME.intervals.forEach(clearInterval);

    GAME.timers = [];
    GAME.intervals = [];
}

function later(fn, ms) {
    const id = setTimeout(fn, ms);
    GAME.timers.push(id);
    return id;
}

function every(fn, ms) {
    const id = setInterval(fn, ms);
    GAME.intervals.push(id);
    return id;
}

function $(id) {
    return document.getElementById(id);
}

function showScreen(id) {
    document.querySelectorAll(".screen").forEach(screen => {
        screen.classList.remove("active");
    });

    const target = $(id);

    if (!target) {
        crash("Missing screen: " + id);
        return;
    }

    target.classList.add("active");
}

function setStage(number, label) {
    GAME.stage = number;
    $("stageCounter").textContent =
        `ARCHIVE ${String(number).padStart(2, "0")} / 11`;

    $("objective").textContent = label || "";
}

function flash() {
    $("flash").classList.remove("active");
    void $("flash").offsetWidth;
    $("flash").classList.add("active");
}

function crash(message) {
    clearTimers();
    GAME.running = false;

    $("errorText").textContent = message;
    showScreen("errorScreen");
}

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/* =========================================================
   INTRO
========================================================= */

$("startButton").addEventListener("click", startArchive);

function startArchive() {
    clearTimers();
    GAME.running = true;

    startPacmanMap(0);
}

/* =========================================================
   PAC-MAN
========================================================= */

const PACMAN = {
    canvas: null,
    ctx: null,

    maps: [
        [
            "####################",
            "#..................#",
            "#.####.######.####.#",
            "#.#..............#.#",
            "#.#.####.##.####.#.#",
            "#..................#",
            "###.##.######.##.###",
            "#..................#",
            "#.####.######.####.#",
            "#.#..............#.#",
            "#.#.####.##.####.#.#",
            "#..................#",
            "####################"
        ],

        [
            "####################",
            "#..................#",
            "#.######.##.######.#",
            "#.#..............#.#",
            "#.#.############.#.#",
            "#..................#",
            "#.####.######.####.#",
            "#..................#",
            "#.#.############.#.#",
            "#.#..............#.#",
            "#.######.##.######.#",
            "#..................#",
            "####################"
        ],

        [
            "####################",
            "#..................#",
            "#.#######..#######.#",
            "#.#..............#.#",
            "#.#.######.######.#.#",
            "#..................#",
            "####.###.##.###.####",
            "#..................#",
            "#.#.######.######.#.#",
            "#.#..............#.#",
            "#.#######..#######.#",
            "#..................#",
            "####################"
        ],

        [
            "####################",
            "#..................#",
            "#.##.#############.#",
            "#....#............#.#",
            "###..#.##########.#.#",
            "#....#............#.#",
            "#.##.#.##########.#.#",
            "#....#............#.#",
            "#.##.#.##########.#.#",
            "#....#............#.#",
            "#.##.#############.#",
            "#..................#",
            "####################"
        ],

        [
            "####################",
            "#..................#",
            "#.####.########.##.#",
            "#.#..............#.#",
            "#.#.####.##.####.#.#",
            "#..................#",
            "#.######..######.###",
            "#..................#",
            "#.#.####.##.####.#.#",
            "#.#..............#.#",
            "#.##.########.####.#",
            "#..................#",
            "####################"
        ]
    ],

    mapIndex: 0,
    grid: [],
    player: {
        x: 1,
        y: 1,
        dir: { x: 0, y: 0 },
        nextDir: { x: 0, y: 0 }
    },

    ghosts: [],
    pellets: 0,
    collected: 0,
    loop: null
};

function startPacmanMap(index) {
    clearTimers();

    PACMAN.mapIndex = index;

    setStage(
        index + 1,
        `COLLECT ALL SIGNALS // MAP ${index + 1}`
    );

    showScreen("pacman");

    $("pacmanMapName").textContent =
        `MAP ${String(index + 1).padStart(2, "0")}`;

    PACMAN.canvas = $("pacmanCanvas");
    PACMAN.ctx = PACMAN.canvas.getContext("2d");

    loadPacmanMap();

    if (PACMAN.loop) {
        cancelAnimationFrame(PACMAN.loop);
    }

    requestAnimationFrame(pacmanFrame);
}

function loadPacmanMap() {
    const source = PACMAN.maps[PACMAN.mapIndex];

    PACMAN.grid = source.map(row => row.split(""));

    PACMAN.player = {
        x: 1,
        y: 1,
        dir: { x: 0, y: 0 },
        nextDir: { x: 0, y: 0 }
    };

    PACMAN.ghosts = [
        {
            x: 18,
            y: 1,
            color: 0,
            dir: { x: -1, y: 0 }
        },
        {
            x: 18,
            y: 11,
            color: 1,
            dir: { x: -1, y: 0 }
        }
    ];

    PACMAN.collected = 0;
    PACMAN.pellets = 0;

    for (let y = 0; y < PACMAN.grid.length; y++) {
        for (let x = 0; x < PACMAN.grid[y].length; x++) {
            if (PACMAN.grid[y][x] === ".") {
                PACMAN.pellets++;
            }
        }
    }

    updatePacmanScore();
}

function isWall(x, y) {
    if (
        y < 0 ||
        y >= PACMAN.grid.length ||
        x < 0 ||
        x >= PACMAN.grid[y].length
    ) {
        return true;
    }

    return PACMAN.grid[y][x] === "#";
}

function canMove(x, y, dir) {
    return !isWall(
        x + dir.x,
        y + dir.y
    );
}

function movePlayer() {
    const p = PACMAN.player;

    if (canMove(p.x, p.y, p.nextDir)) {
        p.dir = { ...p.nextDir };
    }

    if (canMove(p.x, p.y, p.dir)) {
        p.x += p.dir.x;
        p.y += p.dir.y;
    }

    if (PACMAN.grid[p.y][p.x] === ".") {
        PACMAN.grid[p.y][p.x] = " ";
        PACMAN.collected++;
        updatePacmanScore();

        if (PACMAN.collected >= PACMAN.pellets) {
            finishPacmanMap();
        }
    }
}

function moveGhosts() {
    for (const ghost of PACMAN.ghosts) {
        const possible = [
            { x: 1, y: 0 },
            { x: -1, y: 0 },
            { x: 0, y: 1 },
            { x: 0, y: -1 }
        ].filter(dir =>
            canMove(ghost.x, ghost.y, dir)
        );

        if (!possible.length) continue;

        const player = PACMAN.player;

        possible.sort((a, b) => {
            const da =
                Math.abs(
                    ghost.x + a.x - player.x
                ) +
                Math.abs(
                    ghost.y + a.y - player.y
                );

            const db =
                Math.abs(
                    ghost.x + b.x - player.x
                ) +
                Math.abs(
                    ghost.y + b.y - player.y
                );

            return da - db;
        });

        if (Math.random() < 0.25) {
            ghost.dir =
                possible[
                    randomInt(0, possible.length - 1)
                ];
        } else {
            ghost.dir = possible[0];
        }

        if (canMove(
            ghost.x,
            ghost.y,
            ghost.dir
        )) {
            ghost.x += ghost.dir.x;
            ghost.y += ghost.dir.y;
        }
    }
}

function checkGhostCollision() {
    const p = PACMAN.player;

    for (const ghost of PACMAN.ghosts) {
        if (
            ghost.x === p.x &&
            ghost.y === p.y
        ) {
            $("pacmanMessage").textContent =
                "SIGNAL INTERRUPTED.";

            flash();

            p.x = 1;
            p.y = 1;
            p.dir = { x: 0, y: 0 };
            p.nextDir = { x: 0, y: 0 };

            later(() => {
                $("pacmanMessage").textContent = "";
            }, 800);
        }
    }
}

function finishPacmanMap() {
    if (!GAME.running) return;

    GAME.running = false;

    $("pacmanMessage").textContent =
        "SIGNAL ACQUIRED.";

    later(() => {
        GAME.running = true;

        if (PACMAN.mapIndex < PACMAN.maps.length - 1) {
            startPacmanMap(
                PACMAN.mapIndex + 1
            );
        } else {
            startBoss();
        }
    }, 1200);
}

let lastPacmanTick = 0;

function pacmanFrame(time) {
    if (!GAME.running) {
        PACMAN.loop =
            requestAnimationFrame(pacmanFrame);
        return;
    }

    if (time - lastPacmanTick > 115) {
        movePlayer();
        moveGhosts();
        checkGhostCollision();

        lastPacmanTick = time;
    }

    drawPacman();

    PACMAN.loop =
        requestAnimationFrame(pacmanFrame);
}

function drawPacman() {
    const ctx = PACMAN.ctx;

    const rows = PACMAN.grid.length;
    const cols = PACMAN.grid[0].length;

    PACMAN.canvas.width = cols * 30;
    PACMAN.canvas.height = rows * 30;

    ctx.fillStyle = "#000";
    ctx.fillRect(
        0,
        0,
        PACMAN.canvas.width,
        PACMAN.canvas.height
    );

    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            const tile =
                PACMAN.grid[y][x];

            if (tile === "#") {
                ctx.fillStyle = "#171717";
                ctx.fillRect(
                    x * 30,
                    y * 30,
                    30,
                    30
                );

                ctx.strokeStyle = "#333";
                ctx.strokeRect(
                    x * 30 + 2,
                    y * 30 + 2,
                    26,
                    26
                );
            }

            if (tile === ".") {
                ctx.fillStyle = "#ddd";
                ctx.beginPath();
                ctx.arc(
                    x * 30 + 15,
                    y * 30 + 15,
                    3,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            }
        }
    }

    const p = PACMAN.player;

    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(
        p.x * 30 + 15,
        p.y * 30 + 15,
        11,
        0,
        Math.PI * 2
    );
    ctx.fill();

    PACMAN.ghosts.forEach((ghost, index) => {
        ctx.fillStyle =
            index === 0
                ? "#777"
                : "#aaa";

        ctx.beginPath();
        ctx.arc(
            ghost.x * 30 + 15,
            ghost.y * 30 + 15,
            11,
            Math.PI,
            0
        );

        ctx.lineTo(
            ghost.x * 30 + 26,
            ghost.y * 30 + 27
        );

        ctx.lineTo(
            ghost.x * 30 + 4,
            ghost.y * 30 + 27
        );

        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#000";

        ctx.beginPath();
        ctx.arc(
            ghost.x * 30 + 11,
            ghost.y * 30 + 13,
            2,
            0,
            Math.PI * 2
        );
        ctx.fill();

        ctx.beginPath();
        ctx.arc(
            ghost.x * 30 + 19,
            ghost.y * 30 + 13,
            2,
            0,
            Math.PI * 2
        );
        ctx.fill();
    });
}

function updatePacmanScore() {
    $("pacmanScore").textContent =
        `${PACMAN.collected} / ${PACMAN.pellets}`;
}

document.addEventListener("keydown", event => {
    const keyMap = {
        ArrowUp: { x: 0, y: -1 },
        ArrowDown: { x: 0, y: 1 },
        ArrowLeft: { x: -1, y: 0 },
        ArrowRight: { x: 1, y: 0 },

        w: { x: 0, y: -1 },
        s: { x: 0, y: 1 },
        a: { x: -1, y: 0 },
        d: { x: 1, y: 0 }
    };

    const dir = keyMap[event.key];

    if (!dir) return;

    event.preventDefault();

    PACMAN.player.nextDir = dir;
});

document.querySelectorAll(
    ".mobileControls button"
).forEach(button => {
    button.addEventListener(
        "pointerdown",
        event => {
            event.preventDefault();

            const direction =
                button.dataset.dir;

            const dirs = {
                up: { x: 0, y: -1 },
                down: { x: 0, y: 1 },
                left: { x: -1, y: 0 },
                right: { x: 1, y: 0 }
            };

            PACMAN.player.nextDir =
                dirs[direction];
        }
    );
});

/* =========================================================
   BOSS
========================================================= */

const BOSS = {
    hp: 100,
    maxHp: 100,
    active: false
};

function startBoss() {
    clearTimers();

    BOSS.hp = 100;
    BOSS.active = true;
    GAME.running = true;

    setStage(
        6,
        "THE ENTITY MUST BE SILENCED"
    );

    showScreen("boss");

    updateBoss();

    $("bossText").textContent =
        "It knows you're here.";
}

$("attackButton").addEventListener(
    "click",
    bossAttack
);

function bossAttack() {
    if (!BOSS.active) return;

    BOSS.hp -= 10;

    if (BOSS.hp < 0) {
        BOSS.hp = 0;
    }

    updateBoss();

    if (BOSS.hp === 0) {
        BOSS.active = false;

        flash();

        $("bossText").textContent =
            "CONNECTION SEVERED.";

        later(() => {
            startPressure();
        }, 1300);
    } else {
        $("bossText").textContent =
            "IT RESISTS.";
    }
}

function updateBoss() {
    $("bossHp").style.width =
        `${BOSS.hp}%`;

    $("bossHpText").textContent =
        `${BOSS.hp}%`;
}

/* =========================================================
   PRESSURE TEST
========================================================= */

const PRESSURE = {
    rules: [
        {
            text: "PRESS THE BUTTON.",
            expected: "doNothing"
        },
        {
            text: "DO NOT PRESS THE BUTTON.",
            expected: "press"
        },
        {
            text: "PRESS THE BUTTON ONCE.",
            expected: "doNothing"
        },
        {
            text: "DO NOT PRESS.",
            expected: "press"
        },
        {
            text: "PRESS.",
            expected: "doNothing"
        },
        {
            text: "DO NOT PRESS THE BUTTON.",
            expected: "press"
        }
    ],

    index: 0,
    waitingForNothing: false,
    finished: false,
    timer: 30,
    timerId: null
};

function startPressure() {
    clearTimers();

    GAME.running = true;

    setStage(
        7,
        "DO THE OPPOSITE"
    );

    showScreen("pressure");

    PRESSURE.index = 0;
    PRESSURE.finished = false;

    beginPressureRule();
}

function beginPressureRule() {
    if (
        PRESSURE.index >=
        PRESSURE.rules.length
    ) {
        completePressure();
        return;
    }

    const rule =
        PRESSURE.rules[
            PRESSURE.index
        ];

    $("pressureRule").textContent =
        rule.text;

    $("pressureFeedback").textContent = "";

    $("pressureProgress").style.width =
        `${(
            PRESSURE.index /
            PRESSURE.rules.length
        ) * 100}%`;

    PRESSURE.waitingForNothing =
        rule.expected === "doNothing";

    /*
        IMPORTANT:

        The player's puzzle is intentionally inverted.

        GAME SAYS PRESS
        -> player must NOT press.

        GAME SAYS DO NOT PRESS
        -> player MUST press.
    */

    if (PRESSURE.waitingForNothing) {
        $("pressureFeedback").textContent =
            "WAIT.";
        startNothingTimer();
    }
}

function startNothingTimer() {
    if (PRESSURE.timerId) {
        clearTimeout(PRESSURE.timerId);
    }

    /*
        We do NOT make the player wait 60 seconds.

        Two seconds of deliberate inaction
        completes a "do nothing" rule.
    */

    PRESSURE.timerId = setTimeout(() => {
        if (
            PRESSURE.waitingForNothing
        ) {
            pressureSuccess(
                "GOOD. YOU DIDN'T OBEY."
            );
        }
    }, 2000);

    GAME.timers.push(
        PRESSURE.timerId
    );
}

$("pressureButton").addEventListener(
    "click",
    () => {

        if (PRESSURE.finished) return;

        const rule =
            PRESSURE.rules[
                PRESSURE.index
            ];

        /*
            If the rule expects DO NOTHING,
            pressing is an immediate failure.
        */

        if (
            rule.expected ===
            "doNothing"
        ) {
            pressureFail(
                "YOU PRESSED WHEN YOU SHOULDN'T."
            );
            return;
        }

        /*
            If the rule expects PRESS,
            pressing is correct.
        */

        pressureSuccess(
            "GOOD. YOU DISOBEYED."
        );
    }
);

function pressureSuccess(message) {
    if (PRESSURE.finished) return;

    PRESSURE.waitingForNothing = false;

    $("pressureFeedback").textContent =
        message;

    PRESSURE.index++;

    later(() => {
        beginPressureRule();
    }, 500);
}

function pressureFail(message) {
    if (PRESSURE.finished) return;

    $("pressureFeedback").textContent =
        message;

    flash();

    later(() => {
        PRESSURE.index = 0;
        beginPressureRule();
    }, 800);
}

function completePressure() {
    PRESSURE.finished = true;

    $("pressureProgress").style.width =
        "100%";

    $("pressureFeedback").textContent =
        "TEST COMPLETE.";

    later(() => {
        startSecurity();
    }, 1000);
}

/* =========================================================
   SECURITY GRID
========================================================= */

const SECURITY = {
    size: 8,
    path: [],
    position: 0,
    active: false
};

function startSecurity() {
    clearTimers();

    GAME.running = true;

    setStage(
        8,
        "FOLLOW THE SIGNAL"
    );

    showScreen("security");

    createSecurityPath();
    renderSecurityGrid();
}

function createSecurityPath() {
    /*
        Guaranteed valid path.

        Start top-left.
        Move across and down in a
        predictable but hidden route.
    */

    SECURITY.path = [
        0, 1, 2, 3,
        11, 19, 27,
        28, 29, 30, 31,
        39, 47, 55,
        56, 57, 58, 59,
        60, 61, 62, 63
    ];

    SECURITY.position = 0;
    SECURITY.active = true;
}

function renderSecurityGrid() {
    const grid = $("securityGrid");

    grid.innerHTML = "";

    for (
        let i = 0;
        i < SECURITY.size *
            SECURITY.size;
        i++
    ) {
        const cell =
            document.createElement("button");

        cell.className =
            "gridCell";

        cell.dataset.index = i;

        cell.addEventListener(
            "click",
            securityClick
        );

        grid.appendChild(cell);
    }
}

function securityClick(event) {
    if (!SECURITY.active) return;

    const index =
        Number(
            event.currentTarget
                .dataset.index
        );

    const expected =
        SECURITY.path[
            SECURITY.position
        ];

    if (index !== expected) {
        event.currentTarget.classList.add(
            "wrong"
        );

        $("securityFeedback").textContent =
            "WRONG SIGNAL.";

        flash();

        SECURITY.position = 0;

        document
            .querySelectorAll(
                ".gridCell"
            )
            .forEach(cell =>
                cell.classList.remove(
                    "active"
                )
            );

        later(() => {
            $("securityFeedback")
                .textContent = "";
        }, 500);

        return;
    }

    event.currentTarget.classList.add(
        "active"
    );

    SECURITY.position++;

    if (
        SECURITY.position >=
        SECURITY.path.length
    ) {
        SECURITY.active = false;

        $("securityFeedback")
            .textContent =
            "ACCESS GRANTED.";

        later(() => {
            startMemory();
        }, 1000);
    }
}

/* =========================================================
   MEMORY
========================================================= */

const MEMORY = {
    objects: [
        {
            id: "eye",
            icon: "◉",
            name: "EYE"
        },
        {
            id: "key",
            icon: "⚿",
            name: "KEY"
        },
        {
            id: "clock",
            icon: "◷",
            name: "CLOCK"
        },
        {
            id: "camera",
            icon: "▣",
            name: "CAMERA"
        },
        {
            id: "file",
            icon: "▤",
            name: "FILE"
        },
        {
            id: "red",
            icon: "●",
            name: "RED"
        }
    ],

    disappeared: null,
    active: false,
    timer: 8
};

function startMemory() {
    clearTimers();

    GAME.running = true;

    setStage(
        9,
        "REMEMBER WHAT YOU SEE"
    );

    showScreen("memory");

    MEMORY.active = true;

    $("memoryQuestion")
        .classList.add("hidden");

    renderMemoryObjects();

    MEMORY.timer = 8;

    $("memoryTimer").textContent =
        MEMORY.timer;

    const timer = every(() => {
        MEMORY.timer--;

        $("memoryTimer").textContent =
            MEMORY.timer;

        if (MEMORY.timer <= 0) {
            clearInterval(timer);

            GAME.intervals =
                GAME.intervals.filter(
                    id => id !== timer
                );

            hideMemoryObject();
        }
    }, 1000);

    GAME.intervals.push(timer);
}

function renderMemoryObjects() {
    const container =
        $("memoryObjects");

    container.innerHTML = "";

    MEMORY.objects.forEach(obj => {
        const element =
            document.createElement("div");

        element.className =
            "memoryObject";

        element.dataset.id =
            obj.id;

        element.innerHTML = `
            <div class="memoryIcon">
                ${obj.icon}
            </div>
            <div class="memoryName">
                ${obj.name}
            </div>
        `;

        container.appendChild(element);
    });
}

function hideMemoryObject() {
    MEMORY.disappeared =
        MEMORY.objects[
            randomInt(
                0,
                MEMORY.objects.length - 1
            )
        ];

    /*
        Only ONE object disappears.
        This fixes the old version where the
        whole memory board vanished.
    */

    const target =
        document.querySelector(
            `.memoryObject[data-id="${MEMORY.disappeared.id}"]`
        );

    if (target) {
        target.remove();
    }

    $("memoryTimer").textContent = "";

    later(() => {
        $("memoryQuestion")
            .classList.remove("hidden");

        createMemoryAnswers();
    }, 700);
}

function createMemoryAnswers() {
    const container =
        $("memoryAnswers");

    container.innerHTML = "";

    const shuffled = [
        ...MEMORY.objects
    ].sort(() => Math.random() - 0.5);

    shuffled.forEach(obj => {
        const button =
            document.createElement("button");

        button.className =
            "answerButton";

        button.textContent =
            obj.name;

        button.addEventListener(
            "click",
            () => memoryAnswer(obj.id)
        );

        container.appendChild(button);
    });
}

function memoryAnswer(id) {
    if (!MEMORY.active) return;

    if (
        id ===
        MEMORY.disappeared.id
    ) {
        MEMORY.active = false;

        $("memoryFeedback")
            .textContent =
            "CORRECT.";

        later(() => {
            startEyeHunt();
        }, 1000);
    } else {
        $("memoryFeedback")
            .textContent =
            "INCORRECT. REMEMBER AGAIN.";

        later(() => {
            startMemory();
        }, 900);
    }
}

/* =========================================================
   EYE HUNT
========================================================= */

const EYE_HUNT = {
    total: 18,
    target: null,
    active: false,
    eyes: []
};

function startEyeHunt() {
    clearTimers();

    GAME.running = true;

    setStage(
        10,
        "FIND THE ONE THAT WATCHES"
    );

    showScreen("eyeHunt");

    EYE_HUNT.active = true;

    $("eyeFeedback").textContent =
        "";

    createEyes();
}

function createEyes() {
    const field =
        $("eyeField");

    field.innerHTML = "";

    EYE_HUNT.eyes = [];

    /*
        Generate positions with spacing checks.
        This prevents overlapping eyes.
    */

    const positions = [];

    for (
        let i = 0;
        i < EYE_HUNT.total;
        i++
    ) {
        let x;
        let y;
        let attempts = 0;

        do {
            x = randomInt(3, 92);
            y = randomInt(5, 88);
            attempts++;
        } while (
            positions.some(pos =>
                Math.hypot(
                    pos.x - x,
                    pos.y - y
                ) < 8
            ) &&
            attempts < 100
        );

        positions.push({ x, y });
    }

    EYE_HUNT.target =
        randomInt(
            0,
            EYE_HUNT.total - 1
        );

    positions.forEach(
        (position, index) => {

            const eye =
                document.createElement(
                    "button"
                );

            eye.className =
                "eyeTarget";

            eye.style.left =
                `${position.x}%`;

            eye.style.top =
                `${position.y}%`;

            /*
                The real Eye subtly behaves
                differently.

                Its pupil is brighter.
            */

            if (
                index ===
                EYE_HUNT.target
            ) {
                eye.dataset.real =
                    "true";
            }

            eye.addEventListener(
                "click",
                () => eyeClicked(index)
            );

            field.appendChild(eye);

            EYE_HUNT.eyes.push(eye);
        }
    );

    /*
        Give the player a clue after a short delay.
        The correct Eye will briefly pulse.
    */

    later(() => {
        if (!EYE_HUNT.active) return;

        const target =
            EYE_HUNT.eyes[
                EYE_HUNT.target
            ];

        if (target) {
            target.style.borderColor =
                "#fff";

            later(() => {
                if (target) {
                    target.style.borderColor =
                        "";
                }
            }, 300);
        }
    }, 1500);
}

function eyeClicked(index) {
    if (!EYE_HUNT.active) return;

    if (
        index ===
        EYE_HUNT.target
    ) {
        EYE_HUNT.active = false;

        $("eyeFeedback")
            .textContent =
            "YOU FOUND ME.";

        flash();

        later(() => {
            showFinalArchive();
        }, 1200);

        return;
    }

    const eye =
        EYE_HUNT.eyes[index];

    eye.style.opacity = "0.15";

    $("eyeFeedback")
        .textContent =
        "NOT THIS ONE.";

    later(() => {
        $("eyeFeedback")
            .textContent = "";
    }, 400);
}

/* =========================================================
   FINAL ARCHIVE
========================================================= */

function showFinalArchive() {
    clearTimers();

    GAME.running = true;

    setStage(
        11,
        "ARCHIVE COMPLETE"
    );

    showScreen("final");

    $("finalTitle").textContent =
        "YOU FOUND ME.";

    $("finalText").textContent =
        "But this was never the end.";
}

$("enterFinalButton")
    .addEventListener(
        "click",
        () => {

            $("finalTitle")
                .textContent =
                "ARCHIVE UNSEALED.";

            $("finalText")
                .textContent =
                "Something is still waiting inside.";

            $("enterFinalButton")
                .textContent =
                "CLOSE ARCHIVE";

            $("enterFinalButton")
                .onclick = () => {
                    $("finalText")
                        .textContent =
                        "CONNECTION TERMINATED.";
                };
        }
    );

/* =========================================================
   RESTART
========================================================= */

$("restartButton")
    .addEventListener(
        "click",
        () => {
            location.reload();
        }
    );

/* =========================================================
   SAFETY CHECKS
========================================================= */

(function bootCheck() {

    const required = [
        "startButton",
        "pacmanCanvas",
        "attackButton",
        "pressureButton",
        "securityGrid",
        "memoryObjects",
        "eyeField",
        "enterFinalButton"
    ];

    const missing =
        required.filter(
            id => !$(id)
        );

    if (missing.length) {
        crash(
            "Missing required elements: " +
            missing.join(", ")
        );
        return;
    }

})();
