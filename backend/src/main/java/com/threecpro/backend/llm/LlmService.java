package com.threecpro.backend.llm;

import com.google.genai.Client;
import com.google.genai.errors.ApiException;
import com.google.genai.types.Content;
import com.google.genai.types.GenerateContentConfig;
import com.google.genai.types.GenerateContentResponse;
import com.google.genai.types.Part;
import io.github.cdimascio.dotenv.Dotenv;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Scanner;

public class LlmService {

    private static final String MODEL = "gemini-3.5-flash-lite";
    private static final Dotenv ENV = Dotenv.configure().ignoreIfMissing().load();

    public static String refactor(String code) {
        String now = LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd.MM.yyyy HH:mm"));

        String instruction = "This is a C function that needs to be refactored. The aim of refactoring is to decrease the cognitive complexity of the code, improve its readability, and maintainability."
                + "The code should be refactored in a way that it is easier to understand and maintain in the future. "
                + "Do not change the functionality of the code. Furthermore, please ensure that the code is well-formatted and do not change any variable names."
                + "Do not add any comments to the code. Do not add any additional text or explanations, Send only the refactored code. ";

        GenerateContentConfig config = GenerateContentConfig.builder()
                .systemInstruction(Content.fromParts(Part.fromText(instruction)))
                .build();

        try (Client client = Client.builder().apiKey(ENV.get("GEMINI_API_KEY")).build()) {
            GenerateContentResponse response = client.models.generateContent(MODEL, code, config);
            String text = response.text();

            if (text == null || text.isEmpty()) {
                return "Model did not return any text.";
            }
            return text;
        }
    }

    public static void main(String[] args) {
        String key = ENV.get("GEMINI_API_KEY");
        if (key == null || key.isEmpty()) {
            System.out.println("API key is not set. Please check your .env file.");
            return;
        }

        Scanner scanner = new Scanner(System.in);
        System.out.print("Enter command: ");
        String command = scanner.nextLine().trim();

        if (command.equalsIgnoreCase("refactor")) {
            try {
                System.out.println(refactor("Run the test."));
            } catch (ApiException e) {
                System.out.println("API Error: " + e.getMessage());
            }
        } else {
            System.out.println("Unknown command.");
        }
    }
}
