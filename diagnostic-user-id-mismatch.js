// Diagnostic script for user ID mismatch investigation
const jwt = require('jsonwebtoken');
require('dotenv').config();

function analyzeToken(tokenString) {
    if (!tokenString) {
        return { error: "No token provided" };
    }
    
    try {
        // Parse the token without verifying (to see contents)
        const parts = tokenString.split('.');
        if (parts.length !== 3) {
            return { error: "Invalid token format" };
        }
        
        const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
        
        // Also verify with JWT_SECRET if available
        let verified = null;
        if (process.env.JWT_SECRET) {
            try {
                verified = jwt.verify(tokenString, process.env.JWT_SECRET);
            } catch (verifyError) {
                verified = { error: verifyError.message };
            }
        }
        
        return {
            payload,
            verified,
            issued: new Date(payload.iat * 1000).toISOString(),
            expires: new Date(payload.exp * 1000).toISOString(),
            isExpired: payload.exp * 1000 < Date.now()
        };
    } catch (error) {
        return { error: error.message };
    }
}

function simulateUserIdMismatch() {
    console.log("=== USER ID MISMATCH DIAGNOSTIC ===");
    console.log("Analyzing potential sources of user ID confusion:");
    
    // Test scenarios that could cause mismatches
    const scenarios = [
        {
            name: "Different users sharing browser",
            description: "User A logs in, User B uses same browser",
            impact: "High - tokens from different users in same localStorage"
        },
        {
            name: "WebSocket connection race condition",
            description: "Multiple tabs or rapid reconnections",
            impact: "Medium - client mapping confusion in server"
        },
        {
            name: "Token expiry edge case",
            description: "Token expires between REST call and WebSocket",
            impact: "Low - would cause auth errors rather than ID mismatch"
        },
        {
            name: "localStorage contamination",
            description: "Stale user data or token mixing",
            impact: "High - wrong user data sent to server"
        }
    ];
    
    scenarios.forEach((scenario, index) => {
        console.log(`\n${index + 1}. ${scenario.name}`);
        console.log(`   Description: ${scenario.description}`);
        console.log(`   Impact: ${scenario.impact}`);
    });
    
    console.log("\n=== INVESTIGATION RECOMMENDATIONS ===");
    console.log("1. Add browser fingerprinting to detect shared sessions");
    console.log("2. Implement token binding to specific browser sessions");
    console.log("3. Add user ID validation in all WebSocket operations");
    console.log("4. Clear localStorage on every login/logout");
    console.log("5. Add timestamp logging to track connection sequences");
}

// Test token analysis if a sample token is provided
if (process.argv[2]) {
    console.log("\n=== TOKEN ANALYSIS ===");
    const result = analyzeToken(process.argv[2]);
    console.log(JSON.stringify(result, null, 2));
}

simulateUserIdMismatch();

module.exports = { analyzeToken };
