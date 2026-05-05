    Frontend Wizards — Stage 4A
    Build an AI Page Summarizer Chrome Extension

    Objective
    Build a Chrome Extension (Manifest V3) that:

    Extracts content from the current webpage
    Sends it to an AI API
    Displays a structured summary
    Optionally highlights key points on the page
    This must be a real, installable, useful Chrome Extension.

    :brain: What the Extension Should Do
    When a user clicks the extension icon:

    It extracts meaningful content from the current page
    Sends it to an AI provider (OpenAI, Gemini, etc.)
    Displays:
    Bullet-point summary
    Key insights
    Estimated reading time

    Optionally:
    Highlight important sections in-page


    Required Features

    Manifest V3 Setup
    Must include:

    manifest.json
    Background service worker
    Popup UI
    Content script
    Proper permissions
    No deprecated Manifest V2.

    Popup UI
    The popup must include:

    Page title
    “Summarize Page” button
    Loading state
    Summary output area
    Clear/reset button
    UX expectations:

    Responsive
    Clean layout
    No clutter
    Keyboard accessible
    Visible focus states


    :three: Content Script
    The extension must:

    Extract readable page content
    Avoid navigation/sidebar clutter
    Prefer main article content if possible
    Bonus:

    Use heuristic filtering
    Or integrate a readability parser


    :four: AI Integration
    Must:

    Call AI securely
    Never expose API key in frontend
    Use background script or proxy server
    You must NOT:

    Hardcode API keys in content script
    Commit secrets to repo


    :five: Background Service Worker
    Responsible for:

    Receiving message from popup
    Making AI API request
    Returning summary
    Handling errors
    Managing rate limiting (optional)


    :six: Storage
    Use chrome.storage to:

    Cache summaries per URL
    Prevent duplicate API calls
    Save user settings (optional)


    :package: Technical Requirements

    Manifest V3
    Clean file structure
    Modular code
    No console errors
    Graceful error handling
    Minimal required permissions


    :closed_lock_with_key: Security Requirements

    No exposed secrets
    API calls must be secure
    Minimal permissions
    Validate message passing
    Prevent XSS injection
    Sanitize injected content


    :iphone: UI/UX Expectations
    The popup must:

    Show loading spinner while summarizing
    Show error message if API fails
    Display formatted summary (bullets, spacing)
    Handle long summaries gracefully
    Scroll if needed
    Optional:

    Dark/light mode
    Copy summary button
    Word count
    “Summarize in 3 bullet points” option


    :test_tube: Acceptance Criteria
    You will be graded on:

    Extension installs correctly
    Works on most article pages
    Extracts meaningful content
    Summary generated correctly
    No exposed API keys
    Clean architecture
    Proper Chrome messaging
    Good UX polish
    Performance impact is minimal




    :package: Submission Requirements

    GitHub repository
    README including:
    Setup instructions
    Architecture explanation
    AI integration explanation
    Security decisions
    Trade-offs

    Short demo video (2–5 minutes recommended)


    Note on Installation :cy_siren:

    This is a local extension and is not to be uploaded to the Google Chrome Extension Store. Include steps to download and use your extension in the README section.



    Submission Form


    Slack id (Must be unique)
    Deadline: 5th May, 2026
    SUBMISSION LINK HERE
    https://docs.google.com/forms/d/e/1FAIpQLSfwkOeNFu2L-vn6VB9ctH8OFiQkFcTujxs-nwpDhG6C84WZqA/viewform?usp=publish-editor

    











:rocket: Frontend Wizards — Stage 4B

:closed_lock_with_key: Stage 4B — End-to-End Encrypted App
:dart: Objective
Build a secure messaging application that uses End-to-End Encryption (E2EE).

:brain: What is Required
You will build a secure messaging app where:

Data is encrypted on the client
Server never sees plaintext
Only intended users can decrypt content


:key: Core Concept
Encryption happens:

Before sending data to backend
Decryption happens on recipient device
Backend stores only ciphertext


:building_construction: System Architecture
Frontend Responsibilities:

Key generation
Key storage (secure handling)
Encryption before sending
Decryption after receiving
UI & UX
Backend Responsibilities:

Store encrypted data
Manage user identities
Handle authentication
Manage encrypted key exchange


:lock: Required Features
:one: Authentication

Secure login system
Session management
JWT or secure token-based auth


:two: Key Management
Each user must have:

Public key
Stored on backend

Private key
Never leave client
Securely stored (IndexedDB or encrypted storage)



:three: Encrypted Messaging or Notes
Users should be able to:

Create encrypted message
Send to another user
Only recipient can decrypt
Server must:

Never access plaintext
Only store encrypted blobs


:four: Encryption Requirements
Use:

Web Crypto API (recommended)
AES-GCM for symmetric encryption
RSA-OAEP or ECDH for key exchange
Do NOT:

Store raw private keys in plain text
Hardcode keys


:shield: Security Expectations

No sensitive data in localStorage (unless encrypted)
Use HTTPS
Validate all inputs
Handle decryption failures gracefully
Consider replay attacks (bonus)
Consider forward secrecy (bonus)


:iphone: UI/UX Requirements

Clean secure messaging UI
Clear encrypted indicator
Loading states
Error handling
Device compatibility
No AI slop, take UI inspiration from any popular messaging application


:test_tube: Evaluation Criteria

Encryption correctly implemented
Server cannot read plaintext
Proper key management
Secure architecture decisions
Clear separation of concerns
Collaboration clarity
Documentation quality


:computer: API
Base url: https://whisperbox.koyeb.app/
Docs: https://whisperbox.koyeb.app/docs#
Implementation Guide

:package: Submission Requirements

Live demo/Interview
GitHub repository
README including:
Architecture diagram
Encryption flow explanation
Key management explanation
Security trade-offs
Known limitations

Deadline: 5th May, 2026
SUBMISSION LINK
https://docs.google.com/forms/d/e/1FAIpQLSfwkOeNFu2L-vn6VB9ctH8OFiQkFcTujxs-nwpDhG6C84WZqA/viewform?usp=publish-editor







