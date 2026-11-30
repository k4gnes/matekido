import { createPlayGame, shuffle, weightedPick, fmtMinus } from "./playEngine.js?v=1";

const RECORD_MODE = "operation-order-play";

const UI = {
    postman: { title: "📮 Műveleti sorrend a postán", done: "📮 Kézbesítve!" },
    racing: { title: "🏎️ Műveleti sorrend a boxutcában", done: "🏁 Célban értél!" },
    football: { title: "⚽ Műveleti sorrend a pályán", done: "⚽ Vége a meccsnek!" },
    cooking: { title: "🍳 Műveleti sorrend a konyhában", done: "🍳 Tálkák készen!" },
    animals: { title: "🦁 Műveleti sorrend az állatkertben", done: "🦁 Mindig jó!" },
    space: { title: "🤖 Műveleti sorrend az űrhajón", done: "🤖 Küldetés teljesítve!" },
    tram: { title: "🚋 Műveleti sorrend a villamoson", done: "🚋 Mindenütt megálltál!" }
};

const LEVELS = [
    { id: "easy", label: "🌱 Könnyű", forms: ["mult-add", "mult-sub", "div-add", "paren-add", "paren-sub"] },
    { id: "hard", label: "🔥 Kőkemény", forms: ["mult-add", "mult-add", "mult-sub", "div-add", "div-sub", "two-mult", "paren-add", "paren-sub", "chain", "paren-two"] },
    // A negatív számok a 6. osztály tananyaga, ezért a szint csak onnan jelenik meg
    // (a lecke a 3–6. osztály közös, a Game.js a tanuló évfolyamát adja át).
    { id: "neg", label: "⚡ Előjeles", minGrade: 6, forms: ["neg-mul-add", "neg-mul-rev", "neg-sub", "neg-div", "paren-neg", "paren-neg-add"] }
];

const FORM_WEIGHT = {
    "mult-add": 3,
    "mult-add-rev": 3,
    "mult-sub": 3,
    "div-add": 3,
    "div-sub": 2,
    "two-mult": 2,
    "paren-add": 3,
    "paren-sub": 2,
    "chain": 2,
    "paren-two": 1,
    "neg-mul-add": 3,
    "neg-mul-rev": 2,
    "neg-sub": 3,
    "neg-div": 2,
    "paren-neg": 3,
    "paren-neg-add": 2
};

function isParenForm(form) {
    return form.startsWith("paren-");
}

function random(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function normalize(src) {
    return src.replace(/−/g, "-").replace(/\s+/g, "");
}

function evaluate(raw) {
    const src = normalize(raw);
    let i = 0;

    function factor() {
        // Előjel: a kifejezés elején, zárójel után és művelet után is jöhet
        // (pl. "−5", "(−3) × 4", "8 + (−6) ÷ 2"). A bináris jeleket a sum()
        // és a term() már levágja, itt csak az operandus előtti előjel marad.
        let sign = 1;
        while (src[i] === "-" || src[i] === "+") {
            if (src[i] === "-") sign = -sign;
            i++;
        }
        if (src[i] === "(") {
            i++;
            const value = sum();
            if (src[i] === ")") i++;
            return sign * value;
        }
        const start = i;
        while (i < src.length && /\d/.test(src[i])) i++;
        return sign * Number(src.slice(start, i));
    }

    function term() {
        let value = factor();
        while (src[i] === "×" || src[i] === "÷") {
            const op = src[i++];
            const right = factor();
            value = op === "×" ? value * right : value / right;
        }
        return value;
    }

    function sum() {
        let value = term();
        while (src[i] === "+" || src[i] === "-") {
            const op = src[i++];
            const right = term();
            value = op === "+" ? value + right : value - right;
        }
        return value;
    }

    return sum();
}

function evaluateLeftToRight(src) {
    const tokens = normalize(src).match(/\d+|[+\-×÷]/g) ?? [];
    let value = Number(tokens[0]);
    for (let k = 1; k < tokens.length; k += 2) {
        const op = tokens[k];
        const right = Number(tokens[k + 1]);
        if (op === "+") value += right;
        else if (op === "-") value -= right;
        else if (op === "×") value *= right;
        else value /= right;
    }
    return value;
}

function buildExpression(form) {
    switch (form) {
        case "mult-add":
            return `${random(2, 9)} + ${random(2, 9)} × ${random(2, 9)}`;
        case "mult-add-rev":
            return `${random(2, 9)} × ${random(2, 9)} + ${random(2, 9)}`;
        case "mult-sub": {
            const b = random(3, 9);
            const c = random(3, 9);
            return `${b * c + random(1, 9)} − ${b} × ${c}`;
        }
        case "div-add": {
            const c = random(2, 9);
            return `${random(2, 20)} + ${c * random(2, 9)} ÷ ${c}`;
        }
        case "div-sub": {
            const c = random(2, 9);
            const q = random(2, 9);
            return `${c * q + random(1, 9)} − ${c * q} ÷ ${c}`;
        }
        case "two-mult":
            return `${random(2, 9)} × ${random(2, 9)} + ${random(2, 9)} × ${random(2, 9)}`;
        case "paren-add":
            return `(${random(2, 20)} + ${random(2, 9)}) × ${random(2, 9)}`;
        case "paren-sub": {
            const a = random(5, 20);
            return `(${a} − ${random(2, a - 1)}) × ${random(2, 9)}`;
        }
        case "chain": {
            const b = random(2, 9);
            const c = random(2, 9);
            return `${b * c + random(1, 9)} − ${b} × ${c} + ${random(2, 9)}`;
        }
        case "paren-two": {
            const a = random(4, 12);
            return `(${random(2, 9)} + ${random(2, 9)}) × (${a} − ${random(2, a - 1)})`;
        }
        case "neg-mul-add":
            return `${random(2, 9)} + ${random(2, 9)} × (−${random(2, 9)})`;
        case "neg-mul-rev":
            return `(−${random(2, 9)}) × ${random(2, 9)} + ${random(2, 9)}`;
        case "neg-sub":
            return `${random(3, 20)} − ${random(2, 9)} × (−${random(2, 9)})`;
        case "neg-div": {
            const c = random(2, 9);
            return `${random(2, 9)} + (−${c * random(2, 9)}) ÷ ${c}`;
        }
        case "paren-neg":
            return `(−${random(2, 9)} − ${random(2, 9)}) × ${random(2, 9)}`;
        case "paren-neg-add":
            return `(−${random(2, 9)} + ${random(2, 9)}) × ${random(2, 9)}`;
        default:
            return `${random(2, 9)} + ${random(2, 9)} × ${random(2, 9)}`;
    }
}

// `signed`: az előjeles szinten a negatív csali is értékes választás,
// a pozitív szinteken viszont egyáltalán ne jelenjen meg negatív szám.
function buildOptions(expression, answer, signed) {
    const flat = evaluateLeftToRight(expression);
    const noParen = evaluate(expression.replace(/[()]/g, ""));
    const candidates = [flat, noParen, answer + 1, answer - 1, answer + 2, answer - 2, answer + 10, answer - 10];

    const options = [answer];
    for (const value of shuffle(candidates)) {
        if (options.length >= 4) break;
        if (!Number.isInteger(value) || (value < 0 && !signed) || options.includes(value)) continue;
        options.push(value);
    }
    // A kitöltő érték mindig nő, így ütközés esetén sem futhat végtelenül
    // (a régi `answer + options.length + 3` ugyanazzal a számmal maradt volna).
    let filler = answer + 4;
    while (options.length < 4) {
        if (!options.includes(filler)) options.push(filler);
        filler++;
    }
    return shuffle(options);
}

function buildTask(form, signed) {
    const usable = (value) => Number.isInteger(value) && (signed || value >= 0);

    let expression = buildExpression(form);
    let answer = evaluate(expression);

    let guard = 0;
    while (!usable(answer) && guard < 25) {
        expression = buildExpression(form);
        answer = evaluate(expression);
        guard++;
    }
    if (!usable(answer)) {
        expression = `${random(2, 9)} + ${random(2, 9)} × ${random(2, 9)}`;
        answer = evaluate(expression);
    }

    return { expression, answer, options: buildOptions(expression, answer, signed) };
}

export function renderOperationOrderPlay(step, root, next, progress, onResult, onAttempt, grade) {
    // A Game.js a tanuló évfolyamát adja át; ismeretlen évfolyamnál csak az
    // alapszintek (az előjeles a 6. osztály tananyaga).
    const levels = LEVELS.filter(l => l.minGrade === undefined || (grade != null && grade >= l.minGrade));

    return createPlayGame({
        recordMode: RECORD_MODE,
        ui: UI,
        levels,
        defaultLevel: "hard",
        subtitleIdle: "🧮 Egyperces játék · műveleti sorrend",
        lead: "Milyen szinten számolsz? Egy perc alatt annyi feladatot oldasz meg helyesen, amennyit bírsz!",
        subtitleInGame: (state) => `🧮 Egyperces játék · ${LEVELS.find(l => l.id === state.level)?.label ?? ""}`,
        fmt: fmtMinus,

        // A FORM_WEIGHT alapsúlyokat feltöltjük, hogy az első válaszok
        // súlyfrissítése is ugyanarról az értékről induljon.
        startRound: (state) => {
            for (const [form, weight] of Object.entries(FORM_WEIGHT)) state.weights.set(form, weight);
        },

        nextTask: (state) => {
            const forms = LEVELS.find(l => l.id === state.level)?.forms ?? LEVELS[1].forms;
            const forced = state.served === 1 ? forms.filter(isParenForm) : [];
            state.served++;
            const form = forced.length > 0 ? pick(forced) : weightedPick(forms, f => state.weights.get(f) ?? 1);
            const task = buildTask(form, state.level === "neg");
            return {
                key: form,
                missedKey: task.expression,
                display: `${task.expression} = ?`,
                expression: task.expression,
                answer: task.answer,
                options: task.options,
                form: form
            };
        },

        successMessage: (task) => `${task.expression} = ${fmtMinus(task.answer)}!`,
        failMessage: (task) => `💡 ${task.expression} = ${fmtMinus(task.answer)}. Először a zárójel, aztán a szorzás és az osztás, végül az összeadás és a kivonás.`,
        correctDelay: () => 600,
        wrongDelay: () => 2200,
        chipText: (task) => task.expression,
        allGoodText: "Minden feladatot elsőre találtál! 🌟",
        showBestWhenEqual: false
    }, step, root, next, progress);
}
