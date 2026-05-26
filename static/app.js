/* ==========================================================================
   AuraHR Frontend Controller
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // Form and input elements
    const screeningForm = document.getElementById('screeningForm');
    const jobDescription = document.getElementById('jobDescription');
    const dropZone = document.getElementById('dropZone');
    const resumeFileInput = document.getElementById('resumeFile');
    const fileInfo = document.getElementById('fileInfo');
    const fileNameDisplay = document.getElementById('fileName');
    const removeFileBtn = document.getElementById('removeFileBtn');
    
    // Plain text input elements
    const toggleTextInput = document.getElementById('toggleTextInput');
    const textInputContainer = document.getElementById('textInputContainer');
    const resumeTextInput = document.getElementById('resumeText');
    
    // Panel States
    const statePlaceholder = document.getElementById('statePlaceholder');
    const stateLoading = document.getElementById('stateLoading');
    const stateResults = document.getElementById('stateResults');
    const resultsPanel = document.getElementById('resultsPanel');
    
    // Pipeline Steps & Progress
    const stepParsing = document.getElementById('step-parsing');
    const stepScreening = document.getElementById('step-screening');
    const stepRecommendation = document.getElementById('step-recommendation');
    const progressBar = document.getElementById('progressBar');
    
    // Output Elements
    const recommendationBadge = document.getElementById('recommendationBadge');
    const evaluationOutputText = document.getElementById('evaluationOutputText');
    const resumePreviewText = document.getElementById('resumePreviewText');
    const resetBtn = document.getElementById('resetBtn');

    let selectedFile = null;
    let progressInterval = null;

    // ==========================================================================
    // Drag & Drop File Handling
    // ==========================================================================
    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone.classList.add('drag-over');
        }, false);
    });

    ['dragleave', 'dragend', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone.classList.remove('drag-over');
        }, false);
    });

    dropZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        if (files.length > 0) {
            handleFileSelect(files[0]);
        }
    });

    resumeFileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFileSelect(e.target.files[0]);
        }
    });

    function handleFileSelect(file) {
        const ext = file.name.split('.').pop().toLowerCase();
        if (ext !== 'pdf' && ext !== 'txt') {
            alert('Unsupported file format. Please upload a PDF or TXT file.');
            return;
        }
        
        selectedFile = file;
        fileNameDisplay.textContent = `${file.name} (${formatBytes(file.size)})`;
        fileInfo.classList.remove('hidden');
        dropZone.classList.add('hidden');
    }

    removeFileBtn.addEventListener('click', () => {
        selectedFile = null;
        resumeFileInput.value = '';
        fileInfo.classList.add('hidden');
        dropZone.classList.remove('hidden');
    });

    function formatBytes(bytes, decimals = 2) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }

    // ==========================================================================
    // plain text toggling
    // ==========================================================================
    toggleTextInput.addEventListener('click', () => {
        toggleTextInput.classList.toggle('active');
        textInputContainer.classList.toggle('hidden');
    });

    // ==========================================================================
    // tab switcher
    // ==========================================================================
    const tabs = document.querySelectorAll('.tab-btn');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // Remove active classes
            tabs.forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            // Add active class
            tab.classList.add('active');
            const targetContent = document.getElementById(tab.getAttribute('data-tab'));
            targetContent.classList.add('active');
        });
    });

    // ==========================================================================
    // Interactive multi-step progress bar
    // ==========================================================================
    function startProgressSimulation() {
        let percent = 0;
        progressBar.style.width = '0%';
        
        // Reset steps classes
        updateStepState(stepParsing, 'spinner');
        updateStepState(stepScreening, 'pending');
        updateStepState(stepRecommendation, 'pending');

        progressInterval = setInterval(() => {
            if (percent < 95) {
                percent += 1;
                progressBar.style.width = `${percent}%`;
            }

            // Phase changes based on percentage
            if (percent === 15) {
                // Step 1 done, step 2 starts
                updateStepState(stepParsing, 'completed');
                updateStepState(stepScreening, 'spinner');
            } else if (percent === 60) {
                // Step 2 done, step 3 starts
                updateStepState(stepScreening, 'completed');
                updateStepState(stepRecommendation, 'spinner');
            }
        }, 300); // 30 seconds to reach 95%
    }

    function updateStepState(stepElement, state) {
        const icon = stepElement.querySelector('.step-icon');
        icon.className = 'step-icon'; // clear state classes
        
        stepElement.classList.remove('active', 'completed');
        
        if (state === 'spinner') {
            icon.classList.add('spinner');
            stepElement.classList.add('active');
        } else if (state === 'completed') {
            icon.classList.add('completed');
            stepElement.classList.add('completed');
        } else if (state === 'pending') {
            icon.classList.add('pending');
        }
    }

    function stopProgressSimulation(isSuccess) {
        clearInterval(progressInterval);
        progressBar.style.width = '100%';
        
        if (isSuccess) {
            updateStepState(stepParsing, 'completed');
            updateStepState(stepScreening, 'completed');
            updateStepState(stepRecommendation, 'completed');
        }
    }

    // ==========================================================================
    // Markdown custom formatter (Zero-dependency)
    // ==========================================================================
    function parseMarkdownToHTML(markdown) {
        if (!markdown) return '';
        
        let html = markdown;
        
        // Remove trailing and leading spaces
        html = html.trim();
        
        // Convert headers (### header)
        html = html.replace(/^### (.*?)$/gm, '<h3>$1</h3>');
        html = html.replace(/^## (.*?)$/gm, '<h3>$1</h3>');
        html = html.replace(/^# (.*?)$/gm, '<h3>$1</h3>');
        
        // Convert bold text (**text**)
        html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        
        // Convert horizontal rules (---)
        html = html.replace(/^---$/gm, '<hr>');
        
        // Convert bullet lists (* or -)
        // Group multiple lines together to make proper <ul> blocks
        let lines = html.split('\n');
        let inList = false;
        let listHTML = [];
        
        for (let line of lines) {
            let listMatch = line.match(/^[\s]*[-*][\s]+(.*)$/);
            if (listMatch) {
                if (!inList) {
                    listHTML.push('<ul>');
                    inList = true;
                }
                listHTML.push(`<li>${listMatch[1]}</li>`);
            } else {
                if (inList) {
                    listHTML.push('</ul>');
                    inList = false;
                }
                listHTML.push(line);
            }
        }
        
        if (inList) {
            listHTML.push('</ul>');
        }
        
        html = listHTML.join('\n');
        
        // Convert paragraphs for normal non-tagged lines
        html = html.split('\n').map(line => {
            line = line.trim();
            if (!line) return '';
            if (line.startsWith('<h') || line.startsWith('<ul') || line.startsWith('</ul') || line.startsWith('<li') || line.startsWith('<hr')) {
                return line;
            }
            return `<p>${line}</p>`;
        }).join('\n');
        
        return html;
    }

    // ==========================================================================
    // Form submission & api logic
    // ==========================================================================
    screeningForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const jobDescValue = jobDescription.value.trim();
        const resumeTextValue = resumeTextInput.value.trim();
        
        if (!selectedFile && !resumeTextValue) {
            alert('Please upload a resume file or paste plain text resume content.');
            return;
        }

        // Show loading state
        statePlaceholder.classList.remove('active');
        stateLoading.classList.add('active');
        resultsPanel.scrollIntoView({ behavior: 'smooth' });
        
        startProgressSimulation();

        // Build Multi-part Form payload
        const formData = new FormData();
        formData.append('job_description', jobDescValue);
        
        if (selectedFile) {
            formData.append('resume_file', selectedFile);
        }
        if (resumeTextValue) {
            formData.append('resume_text', resumeTextValue);
        }

        try {
            const response = await fetch('/api/screen', {
                method: 'POST',
                body: formData
            });

            const data = await response.json();

            if (data.success) {
                stopProgressSimulation(true);
                
                // Slight delay to let the completed animation settle
                setTimeout(() => {
                    renderResults(data);
                }, 800);
            } else {
                throw new Error(data.detail || 'The screening crew failed to complete the evaluation.');
            }
        } catch (error) {
            stopProgressSimulation(false);
            alert(`Execution Error: ${error.message}`);
            
            // Revert back to placeholder
            stateLoading.classList.remove('active');
            statePlaceholder.classList.add('active');
        }
    });

    // ==========================================================================
    // Render Results
    // ==========================================================================
    function renderResults(data) {
        stateLoading.classList.remove('active');
        stateResults.classList.add('active');

        const resultText = data.result;
        
        // Parse recommendation pill based on manager keywords
        let badgeText = 'Review';
        let badgeClass = 'hold';
        
        const resultUpper = resultText.toUpperCase();
        
        if (resultUpper.includes('PROCEED TO INTERVIEW') || resultUpper.includes('PROCEED')) {
            badgeText = 'Proceed to Interview';
            badgeClass = 'proceed';
        } else if (resultUpper.includes('REJECT') || resultUpper.includes('DECLINE')) {
            badgeText = 'Reject / Decline';
            badgeClass = 'reject';
        } else if (resultUpper.includes('HOLD') || resultUpper.includes('CAUTION')) {
            badgeText = 'Proceed with Caution';
            badgeClass = 'hold';
        }

        // Set recommendation pill
        recommendationBadge.textContent = badgeText;
        recommendationBadge.className = `recommendation-badge ${badgeClass}`;

        // Set main recruiter text report
        evaluationOutputText.innerHTML = parseMarkdownToHTML(resultText);

        // Set parsed preview resume box text
        resumePreviewText.textContent = data.parsed_resume_preview;
        
        // Activate standard tab on render
        tabs[0].click();
    }

    // ==========================================================================
    // Reset back to input state
    // ==========================================================================
    resetBtn.addEventListener('click', () => {
        stateResults.classList.remove('active');
        statePlaceholder.classList.add('active');
        
        // Clear only file inputs, keep job description for convenience
        selectedFile = null;
        resumeFileInput.value = '';
        fileInfo.classList.add('hidden');
        dropZone.classList.remove('hidden');
        resumeTextInput.value = '';
        
        screeningForm.scrollIntoView({ behavior: 'smooth' });
    });
});
