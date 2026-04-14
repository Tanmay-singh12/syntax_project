const quizScreen = document.getElementById("quizScreen");
    const setupScreen = document.getElementById("setupScreen");
    const historyScreen = document.getElementById("historyScreen");
    const timer = document.getElementById("timer");
    const questionText = document.getElementById("questionText");
    const optionsDiv = document.getElementById("options");
    const startBtn = document.getElementById("startBtn");
    const prevBtn = document.getElementById("prevBtn");
    const nextBtn = document.getElementById("nextBtn");
    const submitBtn = document.getElementById("submitBtn");
    const resultBox = document.getElementById("resultBox");
    const historyBtn = document.getElementById("historyBtn");
    const historyBox = document.getElementById("historyBox");

    const topicInput = document.getElementById("topicInput");
    const questionCountInput = document.getElementById("questionCountInput");
    const timeInput = document.getElementById("timeInput");
    const difficultyInput = document.getElementById("difficultyInput");

    let timeLeft = 0;
    let timerId = null;
    let isRunning = false;

    let questions = [];
    let currentIndex = 0;
    let selectedAnswers = [];

    const HISTORY_KEY = "quiz_history";

    const API_KEY = "AIzaSyCjP4ePEcFASXoQUlsMrQhBmrYym1oP7cc";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${API_KEY}`;

    const formatTime = (s) => {
      const mm = String(Math.floor(s / 60)).padStart(2, "0");
      const ss = String(s % 60).padStart(2, "0");
      return `${mm}:${ss}`;
    };

    function extractJSON(text) {
      const match = text.match(/\[[\s\S]*\]/);
      if (match) return match[0];
      return text;
    }

    async function fetchQuizQuestions(topic, count, difficulty) {
      try {
        const prompt = `Generate ${count} multiple choice questions on the topic: "${topic}".
Difficulty level: ${difficulty}.

STRICT RULES:
- Return ONLY valid JSON.
- Do NOT include markdown or backticks.
- Do NOT include any explanation outside JSON.
- Each question must have:
  - question (string)
  - options (array of exactly 4 strings)
  - correct (index 0-3)
  - explanation (string)

Output format:
[
  {
    "question": "string",
    "options": ["A", "B", "C", "D"],
    "correct": 0,
    "explanation": "string"
  }
]`;

        const response = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }]
          })
        });

        const data = await response.json();
        const text = data.candidates[0].content.parts[0].text;
        const jsonText = extractJSON(text);
        return JSON.parse(jsonText);
      } catch (error) {
        console.error("API Error:", error);
        return [];
      }
    }

    function resetQuizUI() {
      clearInterval(timerId);
      isRunning = false;
      questions = [];
      selectedAnswers = [];
      currentIndex = 0;
      timeLeft = 0;
      questionText.textContent = "";
      optionsDiv.innerHTML = "";
      resultBox.innerHTML = "";
      timer.textContent = "00:00";
    }

    function startTimer() {
      clearInterval(timerId);
      isRunning = true;
      timer.textContent = formatTime(timeLeft);

      timerId = setInterval(() => {
        timeLeft--;
        timer.textContent = formatTime(Math.max(timeLeft, 0));

        if (timeLeft <= 0) {
          clearInterval(timerId);
          isRunning = false;
          submitQuiz();
        }
      }, 1000);
    }

    function renderQuestion() {
      const q = questions[currentIndex];
      if (!q) return;

      questionText.textContent = `${currentIndex + 1}. ${q.question}`;
      optionsDiv.innerHTML = "";

      q.options.forEach((opt, index) => {
        const btn = document.createElement("button");
        btn.textContent = opt;
        btn.className = selectedAnswers[currentIndex] === index ? "selected" : "";

        btn.addEventListener("click", () => {
          selectedAnswers[currentIndex] = index;
          renderQuestion();
        });

        optionsDiv.appendChild(btn);
      });

      prevBtn.disabled = currentIndex === 0;
      nextBtn.disabled = currentIndex === questions.length - 1;
    }

    function nextQuestion() {
      if (currentIndex < questions.length - 1) {
        currentIndex++;
        renderQuestion();
      }
    }

    function prevQuestion() {
      if (currentIndex > 0) {
        currentIndex--;
        renderQuestion();
      }
    }

    function saveQuizHistory(score, total) {
      const history = JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];

      const quizRecord = {
        topic: topicInput.value.trim() || "General Knowledge",
        difficulty: difficultyInput.value.trim() || "medium",
        totalQuestions: total,
        score: score,
        date: new Date().toLocaleString(),
        questions: questions.map((q, i) => ({
          question: q.question,
          options: q.options,
          correct: q.correct,
          explanation: q.explanation,
          userAnswer: selectedAnswers[i]
        }))
      };

      history.unshift(quizRecord);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    }

    function submitQuiz() {
      clearInterval(timerId);
      isRunning = false;

      let score = 0;
      questions.forEach((q, i) => {
        if (selectedAnswers[i] === q.correct) score++;
      });

      resultBox.innerHTML = `<h3>Your Score: ${score} / ${questions.length}</h3>`;

      questions.forEach((q, i) => {
        const userAnswer = selectedAnswers[i];
        const userText = userAnswer === undefined ? "Not answered" : q.options[userAnswer];
        const correctText = q.options[q.correct];

        const div = document.createElement("div");
        div.className = "feedback";
        div.innerHTML = `
          <strong>Q${i + 1}:</strong> ${q.question}<br><br>
          <strong>Your Answer:</strong> ${userText}<br>
          <strong>Correct Answer:</strong> ${correctText}<br>
          <strong>Explanation:</strong> ${q.explanation}
        `;
        resultBox.appendChild(div);
      });

      saveQuizHistory(score, questions.length);
    }

    function renderHistory() {
      const history = JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
      historyBox.innerHTML = "";

      if (history.length === 0) {
        historyBox.innerHTML = "<p>No history found.</p>";
        return;
      }

      history.forEach((quiz, quizIndex) => {
        const item = document.createElement("div");
        item.className = "history-item";

        let questionsHTML = "";
        quiz.questions.forEach((q, i) => {
          const userText = q.userAnswer === undefined ? "Not answered" : q.options[q.userAnswer];
          const correctText = q.options[q.correct];

          questionsHTML += `
            <div class="history-question">
              <strong>Q${i + 1}:</strong> ${q.question}<br><br>
              <strong>Your Answer:</strong> ${userText}<br>
              <strong>Correct Answer:</strong> ${correctText}<br>
              <strong>Explanation:</strong> ${q.explanation}
            </div>
          `;
        });

        item.innerHTML = `
          <h4>Quiz ${quizIndex + 1}</h4>
          <div class="history-meta">
            <strong>Topic:</strong> ${quiz.topic} <br>
            <strong>Difficulty:</strong> ${quiz.difficulty} <br>
            <strong>Score:</strong> ${quiz.score} / ${quiz.totalQuestions} <br>
            <strong>Date:</strong> ${quiz.date}
          </div>
          ${questionsHTML}
        `;

        historyBox.appendChild(item);
      });
    }

    startBtn.addEventListener("click", async function () {
      resetQuizUI();

      const topic = topicInput.value.trim() || "General Knowledge";
      const count = Number(questionCountInput.value) || 5;
      const difficulty = difficultyInput.value.trim() || "medium";
      const minutes = Number(timeInput.value) || 1;

      setupScreen.style.display = "none";
      historyScreen.classList.add("hidden");
      quizScreen.style.display = "block";

      questions = await fetchQuizQuestions(topic, count, difficulty);
      selectedAnswers = Array(questions.length).fill(undefined);
      currentIndex = 0;

      if (!questions.length) {
        questionText.textContent = "No questions loaded.";
        return;
      }

      timeLeft = minutes * 60;
      startTimer();
      renderQuestion();
    });

    prevBtn.addEventListener("click", prevQuestion);
    nextBtn.addEventListener("click", nextQuestion);
    submitBtn.addEventListener("click", submitQuiz);

    historyBtn.addEventListener("click", function () {
      setupScreen.style.display = "none";
      quizScreen.style.display = "none";
      historyScreen.classList.remove("hidden");
      renderHistory();
    });