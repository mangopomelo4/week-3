
let inputLocationX = window.innerWidth / 2;
let inputLocationY = window.innerHeight / 2;

let visualObjectsJSON = [];
let canvas;
let inputBox;
let currentObject = -1;
let mouseDown = false;
let promptWords = [];
let huggingFaceAPIKey = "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";

// Reflective questions for follow-ups
const reflectiveQuestions = [
    "What feeling does that bring up for you?",
    "Why do you think that matters to you?",
    "How does that connect to who you are?",
    "What would happen if you leaned deeper into that?",
    "Where does that desire come from?",
    "What are you really seeking?",
    "How does that make you feel about yourself?",
    "What would the opposite of that look like?",
    "Why is that important to you right now?",
    "What would change if you embraced that fully?",
    "What scares you about it?",
    "How does that shape your choices?",
    "What would it mean to let go of that?",
    "What are you becoming through this?",
    "How does that reflect your values?"
];

let questionIndex = 0;

init();

function init() {
    // Perform initialization logic here
    visualObjectsJSON = loadJSONFromLocalStorage();

    initInterface();
    animate();
}

// Animate loop
function animate() {
    // Perform animation logic here
    let ctx = canvas.getContext('2d');
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < visualObjectsJSON.length; i++) {
        displayJSONObject(visualObjectsJSON[i]);

    }
    requestAnimationFrame(animate);
}




async function askChatGPT(userInput) {
    try {
        // Get the next reflective question from our list
        const nextQuestion = reflectiveQuestions[questionIndex % reflectiveQuestions.length];
        questionIndex++;

        // Set the new question as placeholder
        inputBox.setAttribute('placeholder', nextQuestion);
        inputBox.value = '';
        inputBox.disabled = false;
        document.body.style.cursor = "auto";
        inputBox.focus();

        console.log('Generated question:', nextQuestion);
    } catch (error) {
        console.error('Error in askChatGPT:', error);
        inputBox.value = '';
        inputBox.disabled = false;
        document.body.style.cursor = "auto";
        inputBox.setAttribute('placeholder', 'What does that mean to you?');
        inputBox.focus();
    }
}


async function askPictures(promptWord, location) {
    try {
        if (!huggingFaceAPIKey || huggingFaceAPIKey === "") {
            console.error("Hugging Face API key is not set!");
            inputBox.value = '';
            inputBox.setAttribute('placeholder', 'API key not configured. Check console.');
            return;
        }

        inputBox.value = 'Creating image and question...';
        document.body.style.cursor = "progress";

        promptWords.push(promptWord);

        // Generate image using original Replicate proxy
        let replicateProxy = "https://itp-ima-replicate-proxy.web.app/api/create_n_get";
        
        const data = {
            model: "google/imagen-4-fast",
            input: {
                prompt: promptWord
            },
        };

        const options = {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Accept: 'application/json',
            },
            body: JSON.stringify(data),
        };

        const raw_response = await fetch(replicateProxy, options);
        const json_response = await raw_response.json();

        if (!raw_response.ok || !json_response.output) {
            throw new Error(`Image API Error: ${raw_response.status} - ${json_response.error || 'Failed to generate image'}`);
        }

        const imageURL = json_response.output;

        console.log("Image generated:", imageURL);

        // Create and add image to canvas
        let img = document.createElement("img");
        img.style.position = 'absolute';
        img.style.left = location.x + 'px';
        img.style.top = location.y + 'px';
        img.style.width = '256px';
        img.style.height = '256px';
        img.src = imageURL;

        newObject = {
            prompt: promptWord,
            imageURL: imageURL,
            imageModel: 'google/imagen-4-fast',
            x: location.x,
            y: location.y,
            img: img,
            width: 256,
            height: 256
        }
        visualObjectsJSON.push(newObject);
        saveJSONToLocalStorage();

        document.body.style.cursor = "auto";
        inputBox.value = '';
        inputBox.style.display = 'block';

    } catch (error) {
        console.error('Error generating image:', error);
        const errorMsg = error.message || 'Unknown error';
        alert(`Image Generation Error: ${errorMsg}`); // Show error in popup
        inputBox.value = '';
        document.body.style.cursor = "auto";
        inputBox.setAttribute('placeholder', 'Error generating image. Check API key and console.');
        inputBox.disabled = false;
        inputBox.focus();
    }
}




function initInterface() {
    // Get the input box and the canvas element
    canvas = document.createElement('canvas');
    canvas.setAttribute('id', 'myCanvas');
    canvas.style.position = 'absolute';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    canvas.style.left = '0';
    canvas.style.top = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    ctx = canvas.getContext('2d');
    document.body.appendChild(canvas);
    console.log('canvas', canvas.width, canvas.height);


    inputBox = document.createElement('input');
    inputBox.setAttribute('type', 'text');
    inputBox.setAttribute('id', 'inputBox');
    inputBox.setAttribute('placeholder', "What's on your mind?");
    inputBox.style.position = 'absolute';
    inputBox.style.left = '50%';
    inputBox.style.top = '50%';
    inputBox.style.transform = 'translate(-50%, -50%)';
    inputBox.style.zIndex = '100';
    inputBox.style.fontSize = '18px';
    inputBox.style.fontFamily = 'Arial';
    inputBox.style.backgroundColor = 'black';
    inputBox.style.color = 'white';
    inputBox.style.width = '80%';
    inputBox.style.padding = '15px';
    inputBox.style.border = '2px solid white';
    inputBox.style.boxSizing = 'border-box';
    inputBox.style.textAlign = 'center';
    document.body.appendChild(inputBox);
    inputBox.setAttribute('autocomplete', 'off');

    // Add event listener to the input box
    inputBox.addEventListener('keydown', function (event) {
        // Check if the Enter key is pressed

        if (event.key === 'Enter') {
            const inputValue = inputBox.value;
            if (inputValue.trim() === '') return;
            
            var rect = inputBox.getBoundingClientRect()
            let location = { x: rect.left, y: rect.top };
            console.log("Location: ", location);
            askPictures(inputValue, location);
            askChatGPT(inputValue); // Get next reflective question from ChatGPT
            //inputBox.style.display = 'none';
        }
    });



    // Add event listener to the document for mouse down event
    document.addEventListener('mousedown', (event) => {
        mouseDown = true;
        // Check if the mouse is clicked on any of the words
        currentObject = -1;
        for (let i = 0; i < visualObjectsJSON.length; i++) {
            let thisVisualObject = visualObjectsJSON[i];
            if (isOverJSONObject(thisVisualObject, event.clientX, event.clientY)) {
                currentObject = i;
                break;
            }
        }
        console.log("Clicked on ", currentObject);
    });

    document.addEventListener('mousemove', (event) => {
        //move words around
        if (mouseDown && currentObject > -1) {
            console.log("Mouse moved");
            visualObjectsJSON[currentObject].x = event.clientX;
            visualObjectsJSON[currentObject].y = event.clientY;
        }

    });
    document.addEventListener('mouseup', (event) => {
        mouseDown = false
        saveJSONToLocalStorage();

    });

    // Add event listener to the document for double click event
    document.addEventListener('dblclick', (event) => {
        //ask for related words
        inputBox.style.display = 'block';
        inputBox.focus();
        inputBox.style.left = event.clientX + 'px';
        inputBox.style.top = event.clientY + 'px';


        console.log("Document double clicked");
    });
}


function isOverJSONObject(jsonObject, x, y) {
    return (x > jsonObject.x && x < jsonObject.x + jsonObject.width && y > jsonObject.y && y < jsonObject.y + jsonObject.height);
}
function displayJSONObject(jsonObject) {
    let ctx = canvas.getContext('2d');
    // Update logic for the visual object
    ctx.drawImage(jsonObject.img, jsonObject.x, jsonObject.y, jsonObject.width, jsonObject.height);
    ctx.font = '20px Arial';
    ctx.fillStyle = 'black';
    let textWidth = ctx.measureText(jsonObject.prompt).width;
    ctx.fillText(jsonObject.prompt, jsonObject.x + jsonObject.width / 2 - textWidth / 2, jsonObject.y + jsonObject.height + 20);
}

function saveJSONToLocalStorage() {
    localStorage.setItem('visualObjectsJSON', JSON.stringify(visualObjectsJSON));
    console.log("JSON saved to localStorage");
}

function loadJSONFromLocalStorage() {

    loadedJSON = JSON.parse(localStorage.getItem('visualObjectsJSON'));
    if (!loadedJSON) {
        console.log("No JSON found in localStorage");
        return [];
    }
    for (let i = 0; i < loadedJSON.length; i++) {
        let thisVisualObject = loadedJSON[i];
        let img = document.createElement("img");
        img.style.position = 'absolute';
        img.style.left = loadedJSON[i].x + 'px';
        img.style.top = loadedJSON[i].y + 'px';
        img.style.width = '256px';
        img.style.height = '256px';
        img.src = loadedJSON[i].imageURL;
        loadedJSON[i].img = img;
    }
    return loadedJSON;
}

