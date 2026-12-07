
const prescription = document.getElementById("prescription");
const preview = document.getElementById("preview");
const statusText = document.getElementById("status");
const explanation = document.getElementById("explanation");
const language = document.getElementById("language");

const API_URL = "http://127.0.0.1:8001";

let selectedImage = null;
let currentExplanation = "";
let currentLanguage = "en";
let isAnalyzing = false;

const languageCodes = {
    en: "en-IN",
    kn: "kn-IN",
    hi: "hi-IN"
};

// IMAGE UPLOAD AND PREVIEW
prescription.addEventListener("change", function () {
    const file = this.files[0];

    if (!file) return;

    if (!["image/jpeg", "image/png"].includes(file.type)) {
        statusText.textContent = "Please select a JPG or PNG image.";
        this.value = "";
        return;
    }

    selectedImage = file;
    preview.src = URL.createObjectURL(file);
    preview.style.display = "block";

    currentExplanation = "";
    currentLanguage = language.value;

    explanation.textContent =
        "Your prescription explanation will appear here.";

    document.getElementById("answer").textContent = "";

    statusText.textContent = "Prescription image uploaded successfully!";
});


// ANALYZE PRESCRIPTION USING BACKEND
async function analyzePrescription() {

    if (!selectedImage) {
        statusText.textContent =
            "Please upload a prescription image first.";
        return;
    }

    if (isAnalyzing) return;

    isAnalyzing = true;

    const selectedLanguage = language.value;
    const formData = new FormData();

    formData.append("file", selectedImage);
    formData.append("language", selectedLanguage);

    statusText.textContent = "Analyzing prescription. Please wait...";
    explanation.textContent = "";

    try {
        const response = await fetch(API_URL + "/analyze", {
            method: "POST",
            body: formData
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.detail || "Prescription analysis failed."
            );
        }

        if (!result.explanation) {
            throw new Error("No explanation was returned.");
        }

        currentLanguage = selectedLanguage;
        currentExplanation = result.explanation;

        explanation.textContent = currentExplanation;

        document.getElementById("answer").textContent = "";

        statusText.textContent =
            "Prescription analysis completed successfully!";

    } catch (error) {

        statusText.textContent = "Error: " + error.message;

        explanation.textContent =
            "Unable to analyze the prescription. Please try again.";

    } finally {
        isAnalyzing = false;
    }
}


// ANALYZE BUTTON
document.getElementById("analyzeBtn").addEventListener(
    "click",
    analyzePrescription
);


// LANGUAGE SELECTION
language.addEventListener("change", function () {

    currentLanguage = this.value;

    if (selectedImage && currentExplanation) {
        analyzePrescription();
    }
});


// GET AVAILABLE BROWSER VOICES
function getAvailableVoices() {
    return window.speechSynthesis.getVoices();
}


// VOICE EXPLANATION
document.getElementById("listenBtn").addEventListener("click", function () {

    if (!currentExplanation) {
        alert("Please upload an image and click Analyze first.");
        return;
    }

    if (!("speechSynthesis" in window)) {
        alert("Voice support is not available in this browser.");
        return;
    }

    const voices = getAvailableVoices();
    const selectedLanguage = language.value;
    const languageCode = languageCodes[selectedLanguage];

    const selectedVoice = voices.find(voice =>
        voice.lang.toLowerCase() === languageCode.toLowerCase()
    ) || voices.find(voice =>
        voice.lang.toLowerCase().startsWith(selectedLanguage)
    );

    if (selectedLanguage === "kn" && !selectedVoice) {
        alert(
            "Kannada voice is not available on your device or browser. Please install or enable a Kannada text-to-speech voice."
        );
        return;
    }

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(currentExplanation);

    speech.lang = languageCode;
    speech.rate = 0.9;

    if (selectedVoice) {
        speech.voice = selectedVoice;
    }

    speech.onerror = function (event) {
        console.log("Speech error:", event.error);
        statusText.textContent = "Voice playback could not start.";
    };

    window.speechSynthesis.speak(speech);
});


// REFRESH AVAILABLE VOICES
window.speechSynthesis.onvoiceschanged = function () {
    getAvailableVoices();
};


// STOP VOICE
document.getElementById("stopBtn").addEventListener("click", function () {
    window.speechSynthesis.cancel();
});


// DOWNLOAD EXPLANATION
document.getElementById("downloadBtn").addEventListener("click", function () {

    if (!currentExplanation) {
        alert("No explanation available to download.");
        return;
    }

    const blob = new Blob([currentExplanation], {
        type: "text/plain;charset=utf-8"
    });

    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);

    link.href = url;
    link.download = "MediExplain-Explanation.txt";
    link.click();

    URL.revokeObjectURL(url);
});


// PRINT EXPLANATION
document.getElementById("printBtn").addEventListener("click", function () {

    if (!currentExplanation) {
        alert("No explanation available to print.");
        return;
    }

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        alert("Please allow pop-ups to print.");
        return;
    }

    printWindow.document.write(`
        <html>
        <head><title>MediExplain AI</title></head>
        <body>
        <h1>MediExplain AI</h1>
        <pre style="white-space:pre-wrap;font:16px Arial;">
        ${currentExplanation.replace(/</g, "&lt;").replace(/>/g, "&gt;")}
        </pre>
        </body>
        </html>
    `);

    printWindow.document.close();
    printWindow.print();
});


// CLEAR ALL RESULTS
document.getElementById("clearBtn").addEventListener("click", function () {

    prescription.value = "";
    selectedImage = null;

    preview.removeAttribute("src");
    preview.style.display = "none";

    statusText.textContent = "";
    currentExplanation = "";
    currentLanguage = language.value;

    explanation.textContent =
        "Your prescription explanation will appear here.";

    document.getElementById("question").value = "";
    document.getElementById("answer").textContent = "";

    window.speechSynthesis.cancel();
});


// SEVEN EDUCATIONAL STORY SCENES
const scenes = [
    ["📄", "Scene 1: The Prescription", "A patient receives a prescription from a doctor."],
    ["🔍", "Scene 2: Reading", "Prescription information needs careful reading."],
    ["🤖", "Scene 3: Understanding", "Technology helps present available information simply."],
    ["🌐", "Scene 4: Language", "The explanation can be presented in different languages."],
    ["🔊", "Scene 5: Listening", "Voice support helps users listen to information."],
    ["💬", "Scene 6: Questions", "Patients can identify questions to discuss with professionals."],
    ["❤️", "Scene 7: Better Understanding", "Clear communication supports better healthcare understanding."]
];

const story = document.getElementById("story");

scenes.forEach((scene) => {

    const card = document.createElement("div");
    card.className = "story-card";

    const icon = document.createElement("div");
    icon.className = "scene";
    icon.textContent = scene[0];

    const heading = document.createElement("h3");
    heading.textContent = scene[1];

    const description = document.createElement("p");
    description.textContent = scene[2];

    card.append(icon, heading, description);
    story.appendChild(card);
});


// AI QUESTION ASSISTANT
document.getElementById("askBtn").addEventListener("click", async function () {

    const questionInput = document.getElementById("question");
    const answer = document.getElementById("answer");
    const askButton = document.getElementById("askBtn");

    const question = questionInput.value.trim();

    if (!question) {
        answer.textContent = "Please enter your question.";
        return;
    }

    if (!currentExplanation) {
        answer.textContent =
            "Please upload and analyze a prescription first.";
        return;
    }

    askButton.disabled = true;
    askButton.textContent = "Thinking...";
    answer.textContent =
        "MediExplain AI is preparing your answer...";

    try {

        const response = await fetch(API_URL + "/ask", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                question: question,
                explanation: currentExplanation,
                language: language.value
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.detail || "Unable to get an answer."
            );
        }

        answer.textContent = result.answer;

    } catch (error) {

        answer.textContent = "Error: " + error.message;

    } finally {

        askButton.disabled = false;
        askButton.textContent = "Ask →";
    }
});


// LOGIN AND SIGNUP
(function () {

    const loginScreen = document.getElementById("loginScreen");
    const appContent = document.getElementById("appContent");

    const authForm = document.getElementById("authForm");
    const authName = document.getElementById("authName");
    const authEmail = document.getElementById("authEmail");
    const authPassword = document.getElementById("authPassword");

    const authNameField = document.getElementById("authNameField");
    const authTitle = document.getElementById("authTitle");
    const authSubtitle = document.getElementById("authSubtitle");
    const authMessage = document.getElementById("authMessage");

    const authSubmitBtn = document.getElementById("authSubmitBtn");
    const toggleAuthMode = document.getElementById("toggleAuthMode");
    const authSwitchText = document.getElementById("authSwitchText");
    const showPassword = document.getElementById("showPassword");
    const logoutBtn = document.getElementById("logoutBtn");

    let isSignup = false;


    // SWITCH BETWEEN LOGIN AND SIGNUP
    toggleAuthMode.addEventListener("click", function () {

        isSignup = !isSignup;

        authMessage.textContent = "";
        authForm.reset();

        if (isSignup) {

            authTitle.textContent = "Create Account";
            authSubtitle.textContent = "Sign up to use MediExplain AI.";
            authNameField.hidden = false;
            authName.required = true;
            authPassword.autocomplete = "new-password";
            authSubmitBtn.textContent = "Sign Up →";
            authSwitchText.textContent = "Already have an account?";
            toggleAuthMode.textContent = "Login";

        } else {

            authTitle.textContent = "Welcome Back!";
            authSubtitle.textContent =
                "Login to understand your prescription easily.";
            authNameField.hidden = true;
            authName.required = false;
            authPassword.autocomplete = "current-password";
            authSubmitBtn.textContent = "Login →";
            authSwitchText.textContent = "Don't have an account?";
            toggleAuthMode.textContent = "Sign Up";
        }
    });


    // SHOW OR HIDE PASSWORD
    showPassword.addEventListener("change", function () {
        authPassword.type = this.checked ? "text" : "password";
    });


    // PREVENT NORMAL FORM SUBMISSION
    authForm.addEventListener("submit", function (event) {
        event.preventDefault();
    });


    // SUBMIT LOGIN OR SIGNUP
    authSubmitBtn.addEventListener("click", async function () {

        if (!authForm.reportValidity()) return;

        const email = authEmail.value.trim();
        const password = authPassword.value;

        let endpoint;
        let requestData;

        if (isSignup) {

            endpoint = "/signup";

            requestData = {
                name: authName.value.trim(),
                email: email,
                password: password
            };

        } else {

            endpoint = "/login";

            requestData = {
                email: email,
                password: password
            };
        }

        authSubmitBtn.disabled = true;
        authSubmitBtn.textContent = "Please wait...";
        authMessage.textContent = "";

        try {

            const response = await fetch(API_URL + endpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(requestData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.detail || "Something went wrong.");
            }

            if (isSignup) {

                authMessage.textContent =
                    "Account created! Please login.";

                authMessage.style.color = "green";

                toggleAuthMode.click();
                authEmail.value = email;

            } else {

                authMessage.textContent = "Login successful!";
                authMessage.style.color = "green";

                loginScreen.hidden = true;
                appContent.hidden = false;

                window.scrollTo(0, 0);
            }

        } catch (error) {

            authMessage.textContent =
                error.message || "Cannot connect to the backend.";

            authMessage.style.color = "red";

        } finally {

            authSubmitBtn.disabled = false;

            authSubmitBtn.textContent = isSignup
                ? "Sign Up →"
                : "Login →";
        }
    });


    // LOGOUT
    logoutBtn.addEventListener("click", function () {

        appContent.hidden = true;
        loginScreen.hidden = false;

        authForm.reset();
        authMessage.textContent = "";

        isSignup = false;

        authTitle.textContent = "Welcome Back!";
        authSubtitle.textContent =
            "Login to understand your prescription easily.";

        authNameField.hidden = true;
        authName.required = false;
        authPassword.type = "password";

        authSubmitBtn.textContent = "Login →";
        authSwitchText.textContent = "Don't have an account?";
        toggleAuthMode.textContent = "Sign Up";

        window.speechSynthesis.cancel();
        window.scrollTo(0, 0);
    });

})();
