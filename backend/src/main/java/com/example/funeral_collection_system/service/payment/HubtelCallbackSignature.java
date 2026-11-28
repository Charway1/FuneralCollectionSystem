package com.example.funeral_collection_system.service.payment;

import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

@Component
public class HubtelCallbackSignature {

    private final HubtelProperties properties;

    public HubtelCallbackSignature(HubtelProperties properties) {
        this.properties = properties;
    }

    public String sign(String internalReference) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(properties.callbackSecret().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(internalReference.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception exception) {
            throw new IllegalStateException("Could not create the payment callback signature", exception);
        }
    }

    public boolean matches(String internalReference, String suppliedSignature) {
        if (internalReference == null || suppliedSignature == null || suppliedSignature.length() != 64
                || properties.callbackSecret() == null || properties.callbackSecret().length() < 32) {
            return false;
        }
        try {
            byte[] expected = HexFormat.of().parseHex(sign(internalReference));
            byte[] supplied = HexFormat.of().parseHex(suppliedSignature);
            return MessageDigest.isEqual(expected, supplied);
        } catch (IllegalArgumentException invalidHex) {
            return false;
        }
    }
}
