package com.example.funeral_collection_system.service.payment;

import com.example.funeral_collection_system.dto.PaymentMethodOption;
import com.example.funeral_collection_system.model.PaymentAttemptStatus;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

/** Sandbox-only Hubtel hosted checkout adapter. It never handles card or wallet credentials. */
@Component
public class HubtelCheckoutProvider implements PaymentProvider {

    private static final String CHECKOUT_INITIATE_URL =
            "https://developers.hubtel.com/sandbox/v1/payproxyapi/items/initiate";
    private static final String STATUS_BASE_URL =
            "https://developers.hubtel.com/sandbox/v1/api-txnstatus/transactions/";
    private static final String CHECKOUT_HOST = "pay.hubtel.com";

    private final RestClient client;
    private final HubtelProperties properties;
    private final HubtelCallbackSignature callbackSignature;

    public HubtelCheckoutProvider(RestClient hubtelRestClient,
                                  HubtelProperties properties,
                                  HubtelCallbackSignature callbackSignature) {
        this.client = hubtelRestClient;
        this.properties = properties;
        this.callbackSignature = callbackSignature;
    }

    @Override
    public String providerCode() {
        return "HUBTEL";
    }

    @Override
    public List<PaymentMethodOption> enabledMethods() {
        if (!properties.isReady()) {
            return List.of();
        }
        return List.of(new PaymentMethodOption("HUBTEL", "HUBTEL_CHECKOUT",
                "Hubtel Checkout (Mobile Money or Card)", "GHS"));
    }

    @Override
    public PaymentProviderResult initiate(PaymentProviderCommand command) {
        if (!properties.isReady() || !"GHS".equalsIgnoreCase(command.currency())
                || !"HUBTEL_CHECKOUT".equalsIgnoreCase(command.methodCode())) {
            return unknown("Hubtel sandbox is not configured for this payment.");
        }

        String callbackUrl = callbackUrl(command.internalReference());
        String returnUrl = appendQuery(properties.frontendReturnUrl(), "attemptId", command.attemptId());
        Map<String, Object> request = Map.of(
                "totalAmount", command.amount(),
                "description", "Funeral contribution " + command.contributionId(),
                "callbackUrl", callbackUrl,
                "returnUrl", returnUrl,
                "cancellationUrl", returnUrl + "&cancelled=true",
                "merchantAccountNumber", properties.collectionAccount(),
                "clientReference", command.internalReference());

        JsonNode response = client.post()
                .uri(CHECKOUT_INITIATE_URL)
                .headers(headers -> headers.setBasicAuth(properties.apiId(), properties.apiKey()))
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(JsonNode.class);

        String responseCode = text(response, "responseCode", "ResponseCode");
        JsonNode data = child(response, "data", "Data");
        String checkoutUrl = text(data, "checkoutUrl", "CheckoutUrl");
        if (!"0000".equals(responseCode) || !isSafeCheckoutUrl(checkoutUrl)
                || checkoutUrl.length() > 120) {
            // An accepted checkout without a usable URL is ambiguous; it must be reconciled.
            return new PaymentProviderResult(PaymentAttemptStatus.UNKNOWN, null,
                    safeCode(responseCode), null, null,
                    "Hubtel did not return a usable hosted checkout link. Check payment status before retrying.");
        }

        // The existing provider_reference column is used to retain the exact hosted URL so an
        // idempotent repeat can resume checkout without another database migration.
        return new PaymentProviderResult(PaymentAttemptStatus.PENDING, checkoutUrl,
                safeCode(responseCode), null, null, null);
    }

    @Override
    public PaymentProviderResult enquire(PaymentProviderCommand command) {
        if (!properties.isReady()) {
            return unknown("Hubtel sandbox is not configured for this payment.");
        }
        String account = URLEncoder.encode(properties.collectionAccount(), StandardCharsets.UTF_8);
        String reference = URLEncoder.encode(command.internalReference(), StandardCharsets.UTF_8);
        String url = STATUS_BASE_URL + account + "/status?clientReference=" + reference;
        JsonNode response = client.get()
                .uri(url)
                .headers(headers -> headers.setBasicAuth(properties.apiId(), properties.apiKey()))
                .retrieve()
                .body(JsonNode.class);

        String responseCode = text(response, "responseCode", "ResponseCode");
        JsonNode data = child(response, "data", "Data");
        String returnedReference = text(data, "clientReference", "ClientReference");
        String status = text(data, "status", "Status");
        BigDecimal amount = decimal(data, "amount", "Amount");
        if (!"0000".equals(responseCode) || !command.internalReference().equals(returnedReference)
                || amount == null || amount.compareTo(command.amount()) != 0) {
            return unknown("Hubtel could not confirm a matching payment record.");
        }

        BigDecimal fee = decimal(data, "charges", "Charges");
        BigDecimal net = decimal(data, "amountAfterCharges", "AmountAfterCharges");
        if ("Paid".equalsIgnoreCase(status)) {
            return new PaymentProviderResult(PaymentAttemptStatus.SUCCESSFUL,
                    text(data, "transactionId", "TransactionId"), safeCode(responseCode), fee, net, null);
        }
        if ("Unpaid".equalsIgnoreCase(status)) {
            return new PaymentProviderResult(PaymentAttemptStatus.PENDING, null,
                    safeCode(responseCode), fee, net,
                    "Hubtel has not confirmed payment yet. Check again before taking further action.");
        }
        return unknown("Hubtel returned a payment status that needs review.");
    }

    @Override
    public String checkoutUrlFor(String providerReference) {
        return isSafeCheckoutUrl(providerReference) ? providerReference : null;
    }

    public boolean isValidCallbackSignature(String internalReference, String signature) {
        return callbackSignature.matches(internalReference, signature);
    }

    private String callbackUrl(String reference) {
        String base = properties.callbackBaseUrl().replaceAll("/+$", "");
        return base + "/api/payments/callbacks/hubtel/" + reference + "/"
                + callbackSignature.sign(reference);
    }

    private String appendQuery(String url, String key, Object value) {
        if (value == null) {
            throw new IllegalArgumentException("A payment attempt identifier is required");
        }
        return url + (url.contains("?") ? "&" : "?") + key + "="
                + URLEncoder.encode(String.valueOf(value), StandardCharsets.UTF_8);
    }

    private boolean isSafeCheckoutUrl(String value) {
        if (value == null || value.isBlank()) return false;
        try {
            URI uri = URI.create(value);
            return "https".equalsIgnoreCase(uri.getScheme()) && CHECKOUT_HOST.equalsIgnoreCase(uri.getHost())
                    && uri.getUserInfo() == null && uri.getFragment() == null;
        } catch (IllegalArgumentException invalidUri) {
            return false;
        }
    }

    private PaymentProviderResult unknown(String reason) {
        return new PaymentProviderResult(PaymentAttemptStatus.UNKNOWN, null, null, null, null, reason);
    }

    private JsonNode child(JsonNode node, String... names) {
        if (node == null) return null;
        for (String name : names) {
            if (node.has(name)) return node.get(name);
        }
        return null;
    }

    private String text(JsonNode node, String... names) {
        JsonNode value = child(node, names);
        return value == null || value.isNull() ? null : value.asText();
    }

    private BigDecimal decimal(JsonNode node, String... names) {
        JsonNode value = child(node, names);
        return value == null || value.isNull() || !value.isNumber()
                ? null : value.decimalValue();
    }

    private String safeCode(String code) {
        return code != null && code.matches("[A-Za-z0-9_-]{1,32}") ? code : null;
    }
}
