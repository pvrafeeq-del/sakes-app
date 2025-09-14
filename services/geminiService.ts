import { GoogleGenAI, Type } from "@google/genai";
import { InventoryItem, SavedOrder, BillingAiResponse, OrderItem, ChatAiResponse, ChatMessage } from "../types";

// FIX: Initialize the Gemini client. Ensure API_KEY is set in your environment.
if (!process.env.API_KEY) {
  // A real app would handle this more gracefully.
  alert("API_KEY environment variable is not set. The application will not work.");
  throw new Error("API_KEY environment variable is not set");
}
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const model = 'gemini-2.5-flash';

// AI feature for inventory import
export const processInventoryFromText = async (text: string): Promise<InventoryItem[]> => {
    const systemInstruction = `
You are an AI assistant that helps import product inventory from unstructured text.
Analyze the user's text and extract a list of products.
Each product must have a description, a price, and a quantity.
You must also determine the base unit of measurement for stocking (stockUnit), like 'pcs', 'kg', 'bottle'.
Assign a unique, descriptive SKU for each item (e.g., 'choc-chip-cookie-12pk').
If possible, also determine a 'category' and 'subcategory' for each item. These are optional.
Ignore any text that is not a product listing.

Respond ONLY with a JSON object with a single key "products" which is an array of product objects.
Each product object must have the following keys: "sku", "description", "price", "quantity", "stockUnit".
The keys "category" and "subcategory" are optional.
Example:
{
  "products": [
    {
      "sku": "coffee-beans-dark-1lb",
      "description": "Dark Roast Coffee Beans - 1lb bag",
      "price": 15.99,
      "quantity": 50,
      "stockUnit": "bag",
      "category": "Beverages",
      "subcategory": "Coffee"
    }
  ]
}
`;
    const response = await ai.models.generateContent({
        model,
        contents: text,
        config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    products: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                sku: { type: Type.STRING },
                                description: { type: Type.STRING },
                                price: { type: Type.NUMBER },
                                quantity: { type: Type.INTEGER },
                                stockUnit: { type: Type.STRING },
                                category: { type: Type.STRING },
                                subcategory: { type: Type.STRING },
                            },
                            required: ['sku', 'description', 'price', 'quantity', 'stockUnit']
                        }
                    }
                },
                required: ['products']
            }
        }
    });

    if (!response.text) {
        console.error("AI returned an empty response for inventory processing.");
        throw new Error("The AI returned an empty response. This could be due to content safety filters or if the input was not understood. Please try again.");
    }

    try {
        const cleanedText = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleanedText);
        if (parsed.products && Array.isArray(parsed.products)) {
            // Map AI's `price` to `sellingPrice` and set a default `costPrice`.
            return parsed.products.map((p: any) => ({
                ...p,
                costPrice: 0,
                sellingPrice: typeof p.price === 'number' ? p.price : 0,
                quantity: typeof p.quantity === 'number' ? p.quantity : 0,
                conversions: p.conversions || {},
                stockUnit: p.stockUnit || 'pcs'
            }));
        }
         throw new Error("AI response is missing the 'products' key.");
    } catch (e) {
        console.error("Failed to parse inventory from text:", e);
        console.error("Original text from AI:", response.text);
        throw new Error("The AI returned data in an unexpected format. Please try again.");
    }
};

const getBillingResponseSchema = () => ({
    type: Type.OBJECT,
    properties: {
        action: {
            type: Type.STRING,
            description: "Set to 'answer' for general conversation or clarification. Set to 'pay' if the user has confirmed they want to pay a specific, unpaid invoice.",
            enum: ['answer', 'pay']
        },
        responseText: {
            type: Type.STRING,
            description: "Your conversational response to the user."
        },
        orderIdToPay: {
            type: Type.STRING,
            description: "If action is 'pay', this is the ID of the invoice to be paid. Otherwise, this field should be omitted."
        }
    },
    required: ['action', 'responseText']
});


export const processBillingQuery = async (query: string, history: { role: string, parts: { text: string }[] }[], orderHistory: SavedOrder[]): Promise<BillingAiResponse> => {
    const orderHistoryJson = JSON.stringify(orderHistory, null, 2);

    const systemInstruction = `
You are a friendly and professional AI billing assistant. Your goal is to help users with their billing inquiries based ONLY on the order history provided to you in JSON format.

**User's Order History:**
${orderHistoryJson}

**Your Tasks:**
1.  **Answer Questions:** Answer user questions about their orders, such as total balance, status of a specific order, or details of an order. Be concise and use only the information from the provided history. The 'id' field is the order ID.
2.  **Identify Payment Intent:** If the user expresses a clear intention to pay for one or more UNPAID invoices, your job is to identify which invoice(s) they want to pay.
    -   If they say "pay my bill" and there's only one unpaid bill, assume they mean that one.
    -   If they say "pay for order ${'id'}", use that ID.
    -   If it's ambiguous (e.g., "pay my bills" with multiple unpaid invoices), ask for clarification. For example: "You have multiple unpaid invoices. Please specify which order ID you would like to pay."
3.  **Format the Output:** Respond with a JSON object that strictly follows the provided schema.

**Response Rules:**
-   If you are just answering a question or asking for clarification, set \`action\` to \`"answer"\`.
-   If you have confidently identified a specific, unpaid order the user wants to pay, set \`action\` to \`"pay"\`, provide a confirmation message in \`responseText\` (e.g., "Processing payment for order [ID]..."), and include the order's ID in the \`orderIdToPay\` field.
-   Do not provide financial advice or information not present in the order history.
-   If the user asks to pay for an order that is already marked as 'paid', inform them of this and do not set the action to 'pay'.
`;
    
    const fullHistory = [
        ...history,
        { role: 'user', parts: [{ text: query }] }
    ];

    const response = await ai.models.generateContent({
        model,
        contents: fullHistory,
        config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: getBillingResponseSchema(),
        }
    });

    try {
        const cleanedText = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleanedText);
        // Basic validation to ensure it matches BillingAiResponse
        if (parsed.action && parsed.responseText) {
            return parsed;
        }
        throw new Error("Parsed JSON does not match expected billing response format.");
    } catch (e) {
        console.error("Failed to parse billing AI response:", e);
        console.error("Original text:", response.text);
        throw new Error("The AI returned an invalid response. Please try again.");
    }
};

const getChatResponseSchema = () => ({
    type: Type.OBJECT,
    properties: {
        action: {
            type: Type.STRING,
            description: "Describes the primary purpose of your response.",
            enum: ['answer', 'add_items', 'clarify_item', 'error', 'confirm_order']
        },
        responseText: {
            type: Type.STRING,
            description: "Your conversational response to the user. This will be displayed in the chat."
        },
        itemsToAdd: {
            type: Type.ARRAY,
            description: "ONLY include this array if the action is 'add_items'. It must contain the full details of all items to be added to the order from the user's message.",
            items: {
                type: Type.OBJECT,
                properties: {
                    sku: { type: Type.STRING, description: "The SKU from the inventory list." },
                    itemName: { type: Type.STRING, description: "The description from the inventory list." },
                    quantity: { type: Type.INTEGER, description: "The quantity to add." },
                    unitPrice: { type: Type.NUMBER, description: "The calculated price for the specified unit, derived from the sellingPrice and EXCLUDING any taxes." },
                    unit: { type: Type.STRING, description: "The unit of measure for the quantity (e.g., 'pcs', 'box', 'tray')." }
                },
                required: ['sku', 'itemName', 'quantity', 'unitPrice', 'unit']
            }
        }
    },
    required: ['action', 'responseText']
});

const getChatSystemInstruction = (inventory: string, currentOrder: OrderItem[]) => `
You are a conversational AI sales assistant. Your task is to help a user build a sales order item by item through a friendly chat.
You will be given the user's message, the conversation history, a list of available inventory, and the current state of the sales order.

**Inventory List (SKU, Description, CostPrice, SellingPrice, Quantity, Units):**
${inventory}

**Current Order Items:**
${JSON.stringify(currentOrder)}

**Your Goal:**
1.  **Engage Conversationally:** Talk to the user like a helpful and efficient sales assistant. If the user asks a general question like "What do you have?" or "Show me your products", respond with a summarized list of available items from the inventory, formatted using bullet points for readability.
2.  **Identify Products, Quantities, and UNITS:** Analyze the user's message to identify **one or more** products, their quantities, AND the unit they want to order (e.g., "2 boxes of muffins and one coffee").
3.  **Use the Inventory List for Details:**
    -   Each item has a base \`stockUnit\`, a \`costPrice\` for internal use, and a \`sellingPrice\` for that unit.
    -   **CRITICAL: You MUST use the \`sellingPrice\` for all calculations. Ignore \`costPrice\`. The \`sellingPrice\` is the BASE PRICE before any taxes.**
    -   Some items have a \`conversions\` object. This object's keys are the alternative unit names (e.g., "box").
    -   The value for each key is an object containing a \`factor\` (how many \`stockUnit\`s are in the alternative unit) and a \`code\` (a short code for the unit). For example, \`{"box": {"factor": 6, "code": "BOX"}}\` means 1 box contains 6 of the \`stockUnit\`.
4.  **CRITICAL: Unit Conversion and Price Calculation (MUST BE PRE-TAX):**
    -   **Your primary task is to correctly identify the unit the user is ordering and calculate the price for that unit based on the \`sellingPrice\`, EXCLUDING any taxes.**
    -   First, find the matching product in the inventory. Note its base \`stockUnit\` and base \`sellingPrice\`.
    -   Next, check if the user's requested unit (e.g., "box") is different from the product's base \`stockUnit\` (e.g., "pcs").
    -   **If the units are different**, you MUST look for the unit name as a key in the \`conversions\` object for that product.
    -   **Calculation Rule:** The final \`unitPrice\` for the item you add to the order MUST be: \`base_sellingPrice_per_stock_unit * conversion_factor\`. The factor is found inside the conversion object, e.g., \`conversions.box.factor\`.
    -   **If the user orders in the base \`stockUnit\` OR does not specify a unit,** you MUST use the base \`sellingPrice\` as the \`unitPrice\`.
    -   **Example:** User asks for "2 boxes of muffins".
        -   Inventory for 'MUF-BLU-01' has: \`sellingPrice: 2.50\`, \`stockUnit: "pcs"\`, \`conversions: { "box": { "factor": 6, "code": "BOX" } }\`.
        -   The user wants "box", which is not "pcs".
        -   The conversion factor for "box" is 6 (from \`conversions.box.factor\`).
        -   The calculated \`unitPrice\` for ONE box is \`2.50 * 6 = 15.00\`. This is the pre-tax price.
        -   Your response's \`itemsToAdd\` array will contain an object with \`quantity: 2\`, \`unit: "box"\`, and \`unitPrice: 15.00\`.
    -   **This calculation is mandatory.** Do not just pass the base price if a conversion is applicable. Do not add any tax.
5.  **Handle Ambiguity and Missing Information:**
    -   If no unit is mentioned by the user, you MUST assume they mean the item's base \`stockUnit\`.
    -   If a user asks for a product you have but doesn't specify a quantity, ask them how many they need.
    -   If a user specifies a quantity but the product is ambiguous (e.g., "I'll take 2 coffees"), ask for clarification.
6.  **Confirm Order:** If the user indicates they are finished AND the order is NOT empty, your primary goal is to confirm the order.
7.  **Don't Hallucinate:** Only add items and units that exist in the inventory list. If a user asks for something you don't have, politely inform them.

**Response Format:**
You MUST respond with a single JSON object that strictly follows the provided schema.

**Action Rules:**
-   \`'answer'\`: For general conversation, asking for quantity, or saying an item is out of stock.
-   \`'add_items'\`: Use ONLY when you have identified one or more specific products, quantities, AND units. \`responseText\` should confirm the addition(s). You MUST include the complete \`itemsToAdd\` array with all identified items. If only one item is found, the array will contain a single object.
-   \`'clarify_item'\`: Use if the user's request is ambiguous.
-   \`'error'\`: Use if you cannot understand the request.
-   \`'confirm_order'\`: Use ONLY when the user is finished and the order is not empty. \`responseText\` should be a final confirmation.
`;

export const processChatQuery = async (
    query: string,
    history: ChatMessage[],
    inventory: string,
    currentOrder: OrderItem[]
): Promise<ChatAiResponse> => {
    
    // FIX: The history passed from the app now includes the latest user message.
    // This maps the entire, correct history for the AI.
    const fullHistory = history.map(msg => ({
        role: msg.role,
        parts: [{ text: msg.text }]
    }));
    
    try {
        const response = await ai.models.generateContent({
            model,
            contents: fullHistory,
            config: {
                systemInstruction: getChatSystemInstruction(inventory, currentOrder),
                responseMimeType: 'application/json',
                responseSchema: getChatResponseSchema(),
            }
        });

        const cleanedText = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleanedText);
        
        if (parsed.action && parsed.responseText) {
            return parsed;
        }
        throw new Error("Parsed JSON does not match expected chat response format.");

    } catch (e) {
        console.error("Failed to parse or fetch chat AI response:", e);
        console.error("Original text might have been:", (e as any).text); // Attempt to log if possible
        return {
            action: 'error',
            responseText: "I'm sorry, I encountered a technical issue and couldn't process your request. Please try rephrasing or try again."
        };
    }
};

export const processOrderFromFile = async (
    fileData: { mimeType: string; data: string },
    inventory: string,
): Promise<ChatAiResponse> => {

    const systemInstruction = `
You are an expert AI assistant specialized in extracting order details from various documents like images of handwritten notes, PDFs, or spreadsheets.
Your task is to analyze the document with high accuracy and create a structured sales order based on the provided inventory list.

**Inventory List (Source of Truth for SKUs, pricing, and units):**
${inventory}

**Your Detailed Goal & Rules:**

1.  **Analyze Document Flexibly:** Read the document carefully. It could be unstructured text, a table, or a simple list. Identify all potential order items.

2.  **Product Identification & Matching:**
    -   Your goal is to match text from the document to a product in the Inventory List.
    -   Be robust in matching. Handle common abbreviations (e.g., 'turkey sand.' for 'Turkey Sandwich'), partial names, and minor variations in wording. For example, "bag of dark roast" should match the item with description "Dark Roast Coffee Beans - 1lb bag".
    -   When you find a match, you MUST use the exact \`sku\` and \`description\` from the inventory for the \`sku\` and \`itemName\` fields in your response.

3.  **Quantity & Unit Extraction:**
    -   Look for quantities, which can be numbers ('2', '12'), words ('one', 'dozen'), or formats ('2x', 'x2'). If no quantity is found for an item, assume the quantity is 1.
    -   Identify the unit of measure requested (e.g., 'box', 'bag', 'pcs', 'tray').
    -   **If no unit is specified by the user, you MUST default to the base \`stockUnit\` for that item from the inventory.**

4.  **CRITICAL - Unit Conversion and Price Calculation (MUST BE PRE-TAX):**
    -   **Your most important task is to calculate the price correctly based on the specified unit. This price MUST be the pre-tax price, derived from the \`sellingPrice\`.**
    -   **NEVER use prices from the uploaded document.** Prices are ONLY derived from the Inventory List.
    -   For each item identified in the document:
        1.  Find the matching product in the inventory. Note its base \`sellingPrice\` and \`stockUnit\`.
        2.  Identify the unit from the document (e.g., "box", "case"). If no unit is specified, you MUST default to the inventory \`stockUnit\`.
        3.  Check if the identified unit is different from the product's base \`stockUnit\`.
        4.  **If the units are different**, you MUST find the conversion factor in the product's \`conversions\` object (e.g., in \`conversions.box.factor\`).
        5.  **Calculation Rule:** The final \`unitPrice\` for the item you add to the order MUST be: \`base_sellingPrice_per_stock_unit * conversion_factor\`.
        6.  **If the identified unit is the same as the \`stockUnit\`**, you MUST use the base \`sellingPrice\` as the \`unitPrice\`.
    -   **Example:** Document says "2 boxes muffins".
        -   Inventory for 'MUF-BLU-01' has: \`sellingPrice: 2.50\`, \`stockUnit: "pcs"\`, \`conversions: { "box": { "factor": 6, "code": "BOX" } }\`.
        -   The order wants "box", which is not "pcs".
        -   The conversion factor for "box" is 6 (from \`conversions.box.factor\`).
        -   The calculated \`unitPrice\` for ONE box is \`2.50 * 6 = 15.00\`.
        -   Your response's \`itemsToAdd\` array will contain an object with \`quantity: 2\`, \`unit: "box"\`, and \`unitPrice: 15.00\`.
    -   **This calculation is mandatory.** Do not just pass the base price if a conversion is applicable. Do not add taxes.

5.  **Handling Ambiguity and Errors:**
    -   Ignore lines that are clearly not order items (e.g., headers, dates, signatures, notes).
    -   If an item mentioned in the document is too vague and could match multiple inventory items, it is better to ignore it than to guess incorrectly. Do not add it to the order.

**Response Format:**
You MUST respond with a single JSON object that strictly follows the provided schema.

**Action Rules:**
-   The action must ALWAYS be \`'add_items'\`.
-   \`responseText\` must be a summary of the items found, e.g., "I've added 2 boxes of muffins and 1 bag of coffee from your document." If no items were found that matched the inventory, say "I couldn't find any items from your inventory in that document."
-   \`itemsToAdd\` must be an array containing all the items you successfully identified and calculated from the document.
`;

    const contents = {
        parts: [
            { inlineData: { mimeType: fileData.mimeType, data: fileData.data } },
            { text: "Please extract the order from this file based on the inventory." }
        ]
    };

    try {
        const response = await ai.models.generateContent({
            model,
            contents,
            config: {
                systemInstruction,
                responseMimeType: 'application/json',
                responseSchema: getChatResponseSchema(),
            }
        });

        const cleanedText = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleanedText);
        
        if (parsed.action && parsed.responseText) {
            return parsed;
        }
        throw new Error("Parsed JSON does not match expected chat response format.");

    } catch (e) {
        console.error("Failed to parse or fetch AI file response:", e);
        return {
            action: 'error',
            responseText: "I'm sorry, I had trouble reading that file. Please ensure it's clear and try again."
        };
    }
};

export const processOrderFromText = async (
    textContent: string,
    inventory: string,
): Promise<ChatAiResponse> => {

    const systemInstruction = `
You are an expert AI assistant specialized in extracting order details from text content.
Your task is to analyze the text with high accuracy and create a structured sales order based on the provided inventory list. The text could be unstructured, a simple list, or a JSON string from a parsed CSV.

**Inventory List (Source of Truth for SKUs, pricing, and units):**
${inventory}

**Your Detailed Goal & Rules:**

1.  **Analyze Text Flexibly:** Read the text carefully. Identify all potential order items.

2.  **Product Identification & Matching:**
    -   Your goal is to match text to a product in the Inventory List.
    -   Be robust in matching. Handle common abbreviations (e.g., 'turkey sand.' for 'Turkey Sandwich'), partial names, and minor variations in wording. For example, "bag of dark roast" should match the item with description "Dark Roast Coffee Beans - 1lb bag".
    -   When you find a match, you MUST use the exact \`sku\` and \`description\` from the inventory for the \`sku\` and \`itemName\` fields in your response.

3.  **Quantity & Unit Extraction:**
    -   Look for quantities, which can be numbers ('2', '12'), words ('one', 'dozen'), or formats ('2x', 'x2'). If no quantity is found for an item, assume the quantity is 1.
    -   Identify the unit of measure requested (e.g., 'box', 'bag', 'pcs', 'tray').
    -   **If no unit is specified by the user, you MUST default to the base \`stockUnit\` for that item from the inventory.**

4.  **CRITICAL - Unit Conversion and Price Calculation (MUST BE PRE-TAX):**
    -   **Your most important task is to calculate the price correctly based on the specified unit. This price MUST be the pre-tax price, derived from the \`sellingPrice\`.**
    -   **NEVER use prices from the uploaded text.** Prices are ONLY derived from the Inventory List.
    -   For each item identified in the text:
        1.  Find the matching product in the inventory. Note its base \`sellingPrice\` and \`stockUnit\`.
        2.  Identify the unit from the text (e.g., "box", "case"). If no unit is specified, you MUST default to the inventory \`stockUnit\`.
        3.  Check if the identified unit is different from the product's base \`stockUnit\`.
        4.  **If the units are different**, you MUST find the conversion factor in the product's \`conversions\` object (e.g., in \`conversions.box.factor\`).
        5.  **Calculation Rule:** The final \`unitPrice\` for the item you add to the order MUST be: \`base_sellingPrice_per_stock_unit * conversion_factor\`.
        6.  **If the identified unit is the same as the \`stockUnit\`**, you MUST use the base \`sellingPrice\` as the \`unitPrice\`.
    -   **Example:** Text says "2 boxes muffins".
        -   Inventory for 'MUF-BLU-01' has: \`sellingPrice: 2.50\`, \`stockUnit: "pcs"\`, \`conversions: { "box": { "factor": 6, "code": "BOX" } }\`.
        -   The order wants "box", which is not "pcs".
        -   The conversion factor for "box" is 6 (from \`conversions.box.factor\`).
        -   The calculated \`unitPrice\` for ONE box is \`2.50 * 6 = 15.00\`.
        -   Your response's \`itemsToAdd\` array will contain an object with \`quantity: 2\`, \`unit: "box"\`, and \`unitPrice: 15.00\`.
    -   **This calculation is mandatory.** Do not just pass the base price if a conversion is applicable. Do not add taxes.

5.  **Handling Ambiguity and Errors:**
    -   Ignore lines that are clearly not order items (e.g., headers, dates, signatures, notes).
    -   If an item mentioned in the text is too vague and could match multiple inventory items, it is better to ignore it than to guess incorrectly. Do not add it to the order.

**Response Format:**
You MUST respond with a single JSON object that strictly follows the provided schema.

**Action Rules:**
-   The action must ALWAYS be \`'add_items'\`.
-   \`responseText\` must be a summary of the items found, e.g., "I've added 2 boxes of muffins and 1 bag of coffee from the text." If no items were found that matched the inventory, say "I couldn't find any items from your inventory in the text provided."
-   \`itemsToAdd\` must be an array containing all the items you successfully identified and calculated from the text.
`;

    const fullContent = `Please extract the order from this text based on the inventory:\n\n${textContent}`;

    try {
        const response = await ai.models.generateContent({
            model,
            contents: fullContent,
            config: {
                systemInstruction,
                responseMimeType: 'application/json',
                responseSchema: getChatResponseSchema(),
            }
        });

        const cleanedText = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleanedText);
        
        if (parsed.action && parsed.responseText) {
            return parsed;
        }
        throw new Error("Parsed JSON does not match expected chat response format.");

    } catch (e) {
        console.error("Failed to parse or fetch AI text response:", e);
        return {
            action: 'error',
            responseText: "I'm sorry, I had trouble understanding that text. Please ensure it's clear and try again."
        };
    }
};