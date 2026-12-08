document.addEventListener("DOMContentLoaded", () => {
    const textInput = document.getElementById("wordTextInput");
    const totalWordsEl = document.getElementById("totalWords");
    const totalCharsEl = document.getElementById("totalChars");
    const charsNoSpacesEl = document.getElementById("charsNoSpaces");
    const uniqueWordsEl = document.getElementById("uniqueWords");
    const readingTimeEl = document.getElementById("readingTime");
    const totalParagraphsEl = document.getElementById("totalParagraphs");
    const freqListEl = document.getElementById("freqList");

    const copyBtn = document.getElementById("copyBtn");
    const clearBtn = document.getElementById("clearBtn");
    const downloadBtn = document.getElementById("downloadBtn");

    const uploadBtn = document.getElementById("uploadBtn");
    const fileInput = document.getElementById("fileInput");
    const fileStatusEl = document.getElementById("fileUploadStatus");

    function getWordFrequency(text, limit = 8) {
        const words = text.toLowerCase().match(/\b[a-z0-9'-]{2,}\b/gi);
        if (!words) return [];
        const freqMap = {};
        words.forEach(word => {
            freqMap[word] = (freqMap[word] || 0) + 1;
        });

        const totalCount = words.length;
        return Object.entries(freqMap)
            .sort((a, b) => b[1] - a[1])
            .slice(0, limit)
            .map(([word, count]) => ({
                word,
                count,
                percentage: Math.round((count / totalCount) * 100)
            }));
    }

    function updateWordStats() {
        const text = textInput.value;
        const stats = calculateTextStats(text);

        // Unique words calculation
        const wordsArray = text.toLowerCase().match(/\b[a-z0-9'-]+\b/gi) || [];
        const uniqueWordsCount = new Set(wordsArray).size;

        // Reading time calculation (average 200 WPM)
        const minutes = stats.words / 200;
        let readingTimeStr = "0 sec";
        if (stats.words > 0) {
            if (minutes < 1) {
                const sec = Math.ceil(minutes * 60);
                readingTimeStr = `${sec} sec`;
            } else {
                const min = Math.floor(minutes);
                const sec = Math.round((minutes - min) * 60);
                readingTimeStr = sec > 0 ? `${min} min ${sec} sec` : `${min} min`;
            }
        }

        totalWordsEl.textContent = stats.words;
        totalCharsEl.textContent = stats.charsWithSpaces;
        charsNoSpacesEl.textContent = stats.charsNoSpaces;
        uniqueWordsEl.textContent = uniqueWordsCount;
        readingTimeEl.textContent = readingTimeStr;
        totalParagraphsEl.textContent = stats.paragraphs;

        // Update Frequency List
        if (freqListEl) {
            const freqData = getWordFrequency(text);
            if (freqData.length === 0) {
                freqListEl.innerHTML = '<p class="subtitle" style="text-align:left; margin:0;">Enter text above to see word frequency analysis.</p>';
            } else {
                const maxCount = freqData[0].count;
                freqListEl.innerHTML = freqData.map(item => {
                    const barWidth = Math.max(10, Math.round((item.count / maxCount) * 100));
                    return `
                        <div class="freq-item">
                            <span class="freq-word">${escapeHtml(item.word)}</span>
                            <div class="freq-bar-bg">
                                <div class="freq-bar-fill" style="width: ${barWidth}%"></div>
                            </div>
                            <span class="freq-count">${item.count} (${item.percentage}%)</span>
                        </div>
                    `;
                }).join("");
            }
        }
    }

    function escapeHtml(str) {
        return str.replace(/[&<>"']/g, match => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        })[match]);
    }

    textInput.addEventListener("input", updateWordStats);

    copyBtn.addEventListener("click", () => {
        copyToClipboard(textInput.value, copyBtn);
    });

    clearBtn.addEventListener("click", () => {
        textInput.value = "";
        updateWordStats();
        textInput.focus();
    });

    downloadBtn.addEventListener("click", () => {
        downloadTextFile("word-count-text.txt", textInput.value);
    });

    // ---- File upload (.txt / .docx / .pdf) ----
    // Everything is read in the browser; no file is ever uploaded anywhere.
    function setFileStatus(message, isError) {
        if (!fileStatusEl) return;
        fileStatusEl.textContent = message;
        fileStatusEl.classList.toggle("upload-error", !!isError);
    }

    async function extractTextFromFile(file) {
        const name = file.name || "";
        const ext = name.split(".").pop().toLowerCase();
        if (ext === "txt") {
            return await file.text();
        }
        if (ext === "docx") {
            if (typeof mammoth === "undefined") {
                throw new Error("The Word file reader failed to load. Please check your connection and try again.");
            }
            const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
            return result.value;
        }
        if (ext === "pdf") {
            if (typeof pdfjsLib === "undefined") {
                throw new Error("The PDF reader failed to load. Please check your connection and try again.");
            }
            pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
            const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
            let text = "";
            for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
                const page = await pdf.getPage(pageNum);
                const content = await page.getTextContent();
                text += content.items.map(item => item.str).join(" ") + "\n";
            }
            return text;
        }
        throw new Error("Unsupported file type. Please upload a .txt, .docx or .pdf file.");
    }

    async function handleFile(file) {
        if (!file) return;
        setFileStatus("Reading " + file.name + "\u2026", false);
        try {
            const text = await extractTextFromFile(file);
            if (!text.trim()) {
                setFileStatus("Could not find any text in " + file.name + ".", true);
                return;
            }
            textInput.value = text;
            updateWordStats();
            setFileStatus("Loaded: " + file.name, false);
            textInput.focus();
        } catch (err) {
            console.error("File upload failed", err);
            setFileStatus("Could not read " + file.name + ". Please try a .txt, .docx or .pdf file.", true);
        }
    }

    if (uploadBtn && fileInput) {
        uploadBtn.addEventListener("click", () => fileInput.click());
        fileInput.addEventListener("change", () => {
            handleFile(fileInput.files[0]);
            fileInput.value = "";
        });
    }

    // Drag-and-drop onto the textarea
    ["dragover", "dragenter"].forEach(eventName => {
        textInput.addEventListener(eventName, event => {
            event.preventDefault();
            textInput.classList.add("drag-over");
        });
    });
    ["dragleave", "drop"].forEach(eventName => {
        textInput.addEventListener(eventName, event => {
            event.preventDefault();
            textInput.classList.remove("drag-over");
        });
    });
    textInput.addEventListener("drop", event => {
        handleFile(event.dataTransfer && event.dataTransfer.files[0]);
    });

    updateWordStats();
});
