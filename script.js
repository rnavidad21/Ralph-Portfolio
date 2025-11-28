const themeIconId = 'theme-icon';

function applyTheme(theme){
    document.body.classList.remove('light','dark');
    document.body.classList.add(theme);
    const icon = document.getElementById(themeIconId);
    if(icon){
        // Ensure the correct icon is used based on the applied theme
        if(theme === 'light'){
            icon.className = 'bi bi-brightness-high';
        } else {
            icon.className = 'bi bi-moon-stars-fill';
        }
    }
}


function toggleTheme(){
    const current = document.body.classList.contains('dark') ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    localStorage.setItem('preferred-theme', next);
}


// Attach theme toggle listener to all buttons (each page has its own button element)
document.querySelectorAll('.theme-btn').forEach(btn => btn.addEventListener('click', toggleTheme));


// initial load
const saved = localStorage.getItem('preferred-theme') || 'light';
applyTheme(saved);


// set years in footers
// Uses the loop and the specific element IDs you provided
['year','year2','year3','year4','year5','year6'].forEach(id => {
    const el = document.getElementById(id);
    if(el) el.textContent = new Date().getFullYear();
});


// -------------------------------------
// Sidebar Menu Logic
// -------------------------------------
const sidebar = document.getElementById('sidebar-menu');
const sidebarToggle = document.getElementById('sidebar-toggle');
const sidebarClose = document.getElementById('close-sidebar');
const sidebarOverlay = document.getElementById('sidebar-overlay');

function openSidebar() {
    sidebar.classList.add('open');
    sidebarOverlay.style.display = 'block';
    document.body.style.overflow = 'hidden'; // Prevent scrolling background
}

function closeSidebar() {
    sidebar.classList.remove('open');
    sidebarOverlay.style.display = 'none';
    document.body.style.overflow = 'auto'; // Re-enable scrolling
}

// Open sidebar on toggle click
if (sidebarToggle) {
    sidebarToggle.addEventListener('click', openSidebar);
}

// Close sidebar on close button or overlay click
if (sidebarClose) {
    sidebarClose.addEventListener('click', closeSidebar);
}
if (sidebarOverlay) {
    sidebarOverlay.addEventListener('click', closeSidebar);
}

// Close sidebar when a link is clicked (navigating to a new page)
document.querySelectorAll('.sidebar-links a').forEach(link => {
    link.addEventListener('click', closeSidebar);
});
// -------------------------------------


// --- CORE GRADING SYSTEM LOGIC FOR INTERACTIVE SIMULATION ---

const calculateGrade = (avg) => {
    if (avg >= 90) return 'A';
    else if (avg >= 80) return 'B';
    else if (avg >= 70) return 'C';
    else if (avg >= 60) return 'D';
    else return 'F';
};

// Helper function to format the output line to match C's printf padding
const formatResultLine = (name, total, average, grade) => {
    // Simulate printf("%-15s %-10d %-10.2f %-10c\n", ...)
    const nameStr = name.padEnd(15);
    const totalStr = String(total).padEnd(10);
    const avgStr = average.toFixed(2).padEnd(10);
    const gradeStr = grade.padEnd(10);
    return `${nameStr}${totalStr}${avgStr}${gradeStr}`;
};

// State variables for the simulation
let simulationActive = false;
let currentState = 0; // 0: Awaiting numStudents, 1: Awaiting student name, 2: Awaiting marks
let numStudents = 0;
let currentStudent = 0;
let currentSubject = 0;
const numSubjects = 5;
const students = [];
let lastPromptLength = 0; // Tracks length of text before user input starts

// Main function to initialize and reset the simulation
function startSimulation() {
    const outputElement = document.getElementById('c-output');
    outputElement.value = ''; // Clear output
    students.length = 0; // Clear student data
    currentState = 0;
    currentStudent = 0;
    currentSubject = 0;
    numStudents = 0;
    simulationActive = true;

    outputElement.readOnly = false;
    printPrompt("Enter number of students: ");
    
    // Set focus to the textarea
    outputElement.focus();
}

/**
 * Ensures the cursor stays after the prompt text.
 * Prevents the user from deleting or modifying the simulated program output.
 */
function enforceCursorPosition() {
    const outputElement = document.getElementById('c-output');
    // If the cursor selection starts before the last prompt marker,
    // force the selection back to the end of the current text (the prompt start)
    if (outputElement.selectionStart < lastPromptLength) {
        outputElement.setSelectionRange(outputElement.value.length, outputElement.value.length);
    }
}


// Function to print text and move the cursor to the end
function printPrompt(text) {
    const outputElement = document.getElementById('c-output');
    outputElement.value += text;
    // Update marker for where user input starts
    lastPromptLength = outputElement.value.length;
    outputElement.scrollTop = outputElement.scrollHeight;
    outputElement.setSelectionRange(outputElement.value.length, outputElement.value.length);
}

// Function to process user input (simulating scanf)
function processInput(e) {
    if (!simulationActive) return; // Ignore if not running
    
    // Check if the user is trying to use backspace or delete before the prompt area
    const outputElement = document.getElementById('c-output');
    const isEditingPromptArea = outputElement.selectionStart < lastPromptLength || outputElement.selectionEnd < lastPromptLength;
    
    if (isEditingPromptArea && (e.key === 'Backspace' || e.key === 'Delete')) {
        e.preventDefault();
        return;
    }
    
    // We only process on 'Enter' key press
    if (e.key !== 'Enter') return;
    
    
    // Prevent default Enter behavior (it adds a new line *before* we process)
    e.preventDefault();

    // 1. Extract the actual input (text added after the last prompt)
    const fullText = outputElement.value;
    // Input is the part after the last prompt marker, before the cursor/end
    let input = fullText.substring(lastPromptLength).trim();
    
    // Add the newline to the console trace now that we've captured the input
    outputElement.value += '\n';

    let nextPrompt = "";
    let validInput = true;

    // 2. Process input based on state
    if (currentState === 0) {
        // Awaiting number of students
        const n = parseInt(input);
        if (isNaN(n) || n <= 0) {
            validInput = false;
            // Remove the newline we added, then print the error prompt
            outputElement.value = outputElement.value.substring(0, outputElement.value.length - 1);
            nextPrompt = "Invalid number. Enter number of students: ";
        } else {
            numStudents = n;
            currentState = 1;
            nextPrompt = `\nEnter name of student ${currentStudent + 1}: `;
        }
    
    } else if (currentState === 1) {
        // Awaiting student name
        const name = input || "DefaultName"; // Accept empty input
        students[currentStudent] = { name: name, total: 0, marks: [] };
        
        currentState = 2; // Move to marks input
        currentSubject = 0;
        nextPrompt = `Enter marks for subject ${currentSubject + 1}: `;

    } else if (currentState === 2) {
        // Awaiting marks
        let mark = parseInt(input);
        // C program behavior: invalid input is treated as 0 for integer type (or crashes, we'll use 0)
        if (isNaN(mark) || mark < 0 || mark > 100) {
            mark = 0;
        }

        // Save mark and update total
        students[currentStudent].marks.push(mark);
        students[currentStudent].total += mark;
        currentSubject++;

        if (currentSubject < numSubjects) {
            // Still collecting marks for the current student
            nextPrompt = `Enter marks for subject ${currentSubject + 1}: `;
        } else {
            // Finished collecting marks for the current student
            const student = students[currentStudent];
            student.average = student.total / numSubjects;
            student.grade = calculateGrade(student.average);
            
            currentStudent++;
            
            if (currentStudent < numStudents) {
                // Move to the next student
                currentState = 1;
                nextPrompt = `\nEnter name of student ${currentStudent + 1}: `;
            } else {
                // All students entered, display final results and END PROGRAM
                displayFinalResults();
                return; // Exit the function immediately after displaying results
            }
        }
    }
    
    // 3. Print the next prompt if the program hasn't ended
    if (validInput) {
        printPrompt(nextPrompt);
    }
}

function displayFinalResults() {
    const outputElement = document.getElementById('c-output');
    simulationActive = false; // Program ends here
    
    let resultTrace = "\n===== Student Results =====\n";
    resultTrace += "Name           Total     Average   Grade     \n"; // Fixed spacing to match the formatResultLine
    
    students.forEach(student => {
        resultTrace += formatResultLine(student.name, student.total, student.average, student.grade) + '\n';
    });
    
    resultTrace += "\nProgram ended.\n";

    outputElement.value += resultTrace;
    outputElement.readOnly = true; // Lock the console after simulation is complete
    outputElement.scrollTop = outputElement.scrollHeight; // Scroll to end
}


// Simulated "run" for the C project
const runC = document.getElementById('run-c');
if(runC){
    runC.addEventListener('click', startSimulation);

    // Listen for key press on the output element
    const outputElement = document.getElementById('c-output');
    
    // Listen for Enter key press to process input
    outputElement.addEventListener('keydown', processInput);
    
    // NEW: Listen for any key up/down to enforce cursor position and protect the prompt
    outputElement.addEventListener('keyup', enforceCursorPosition);
    outputElement.addEventListener('click', enforceCursorPosition);
}


// Simulated "run" for the Java project
const runJava = document.getElementById('run-java');
if(runJava){
    runJava.addEventListener('click', ()=>{
        const out = document.getElementById('java-output');
        out.textContent = 'Enter number of courses: 3\nCourse 1: Data Structures\nCourse 2: Web Development\nCourse 3: Database Systems';
    });
}


// Project link navigation logic (for project pages)
document.querySelectorAll('.nav-links a').forEach(link => {
    if (link.textContent.includes("Back to Projects")) {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            window.location.href = 'projects.html';
        });
    }
});


// ------------------------------------------------
// EmailJS Contact Form Integration (FIXED) 📧
// ------------------------------------------------

// Your EmailJS Credentials:
const SERVICE_ID = 'service_8eiszyj';
const TEMPLATE_ID = 'template_vtsjmva';
const PUBLIC_KEY = 'bPGUnW2V_cjK3xcDR'; // You should secure this if moving to a backend, but for EmailJS frontend use, this is standard.

// 1. Initialize EmailJS with your public key (FIXED: Moved out of IIFE, uses constant)
emailjs.init({
    publicKey: PUBLIC_KEY,
});


// 2. Handle form submission
const contactForm = document.getElementById('contact-form');
const formStatus = document.getElementById('form-status');
const submitBtn = document.getElementById('submit-btn');
const emailInput = document.getElementById('email'); // Targeted for dark mode background fix

// The existing variable 'form' in your original code snippet was undefined.
// Using the correctly defined 'contactForm' here.
if (contactForm) {

    // Removed the redundant local definitions of formStatus and submitBtn here

    contactForm.addEventListener('submit', function(event) {
        event.preventDefault();

        // 3. Prepare UI for submission
        formStatus.textContent = 'Sending...';
        formStatus.style.color = '#007bff'; // Blue for pending
        // formStatus.style.fontFamily = "'Work Sans', sans-serif"; // 🛠️ Removed: FONT FIX is better handled in CSS
        submitBtn.disabled = true; // Disable button to prevent multiple submissions

        // 4. Send the email (FIXED: Using constants SERVICE_ID and TEMPLATE_ID)
        emailjs.sendForm(SERVICE_ID, TEMPLATE_ID, this)
            .then(function() {
                // Success
                formStatus.textContent = 'Message sent successfully! I will be in touch soon.';
                formStatus.style.color = '#28a745'; // Green for success
                contactForm.reset(); // Clear the form (used contactForm instead of 'form')

                // 🌟 FIX: Restore the input background color after form.reset()
                if (emailInput && document.body.classList.contains('dark')) {
                    // Set specific dark mode background after reset
                    emailInput.style.backgroundColor = '#1c0a3b';
                } else if (emailInput) {
                    // Clear the inline style in light mode
                    emailInput.style.backgroundColor = '';
                }

            }, function(error) {
                // Error
                console.error('EmailJS Error:', error);
                formStatus.textContent = 'Failed to send message. Please try again or use the direct email link.';
                formStatus.style.color = '#dc3545'; // Red for error
            })
            .finally(function() {
                submitBtn.disabled = false; // Re-enable the button
            });
    });
}