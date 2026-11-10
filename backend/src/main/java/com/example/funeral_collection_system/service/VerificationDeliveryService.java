package com.example.funeral_collection_system.service;

import com.example.funeral_collection_system.model.AuthChallengeChannel;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.util.Map;

@Service
public class VerificationDeliveryService {
    private final RestClient client;
    private final String brevoApiKey;
    private final String brevoSenderEmail;
    private final String brevoSenderName;
    private final String hubtelClientId;
    private final String hubtelClientSecret;
    private final String hubtelSenderId;

    public VerificationDeliveryService(
            RestClient.Builder builder,
            @Value("${BREVO_API_KEY:}") String brevoApiKey,
            @Value("${BREVO_SENDER_EMAIL:}") String brevoSenderEmail,
            @Value("${BREVO_SENDER_NAME:Funeral Collection System}") String brevoSenderName,
            @Value("${HUBTEL_SMS_CLIENT_ID:}") String hubtelClientId,
            @Value("${HUBTEL_SMS_CLIENT_SECRET:}") String hubtelClientSecret,
            @Value("${HUBTEL_SMS_SENDER_ID:}") String hubtelSenderId) {
        this.client = builder.build();
        this.brevoApiKey = brevoApiKey;
        this.brevoSenderEmail = brevoSenderEmail;
        this.brevoSenderName = brevoSenderName;
        this.hubtelClientId = hubtelClientId;
        this.hubtelClientSecret = hubtelClientSecret;
        this.hubtelSenderId = hubtelSenderId;
    }

    public void send(AuthChallengeChannel channel, String destination, String code, boolean recovery) {
        String purpose = recovery ? "password recovery" : "contact verification";
        String content = "Your Funeral Collection System " + purpose + " code is " + code
                + ". It expires in 10 minutes. If you did not request this, ignore this message.";
        try {
            if (channel == AuthChallengeChannel.EMAIL) {
                sendEmail(destination, content, purpose);
            } else {
                sendSms(destination, content);
            }
        } catch (RuntimeException deliveryFailure) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "The verification message could not be sent. Please try again later.");
        }
    }

    private void sendEmail(String destination, String content, String purpose) {
        if (brevoApiKey.isBlank() || brevoSenderEmail.isBlank()) {
            throw new IllegalStateException("Email delivery is not configured");
        }
        client.post()
                .uri("https://api.brevo.com/v3/smtp/email")
                .header("api-key", brevoApiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                        "sender", Map.of("email", brevoSenderEmail, "name", brevoSenderName),
                        "to", new Object[]{Map.of("email", destination)},
                        "subject", "Funeral Collection System " + purpose,
                        "textContent", content))
                .retrieve()
                .toBodilessEntity();
    }

    private void sendSms(String destination, String content) {
        if (hubtelClientId.isBlank() || hubtelClientSecret.isBlank() || hubtelSenderId.isBlank()) {
            throw new IllegalStateException("SMS delivery is not configured");
        }
        HttpHeaders headers = new HttpHeaders();
        headers.setBasicAuth(hubtelClientId, hubtelClientSecret);
        headers.setContentType(MediaType.APPLICATION_JSON);
        client.post()
                .uri("https://sms.hubtel.com/v1/messages/send")
                .headers(existing -> existing.addAll(headers))
                .body(Map.of("from", hubtelSenderId, "to", destination, "content", content))
                .retrieve()
                .toBodilessEntity();
    }
}
