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

        String instruction = "This is a test to check that the API works. "
                + "Print LABADUBADABDAB, then the date and time, "
                + "then a random quote from Mustafa Kemal Ataturk which different from last one. "
                + "The current date and time is " + now + ".";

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
