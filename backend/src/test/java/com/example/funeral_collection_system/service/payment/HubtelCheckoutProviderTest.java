package com.example.funeral_collection_system.service.payment;

import com.example.funeral_collection_system.model.PaymentAttemptStatus;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class HubtelCheckoutProviderTest {

    private MockRestServiceServer server;

    @AfterEach
    void verifyRequests() {
        if (server != null) server.verify();
    }

    @Test
    void startsHostedCheckoutAndRetainsTheExactSafeUrlForRetries() {
        RestClient.Builder builder = RestClient.builder();
        server = MockRestServiceServer.bindTo(builder).build();
        HubtelCheckoutProvider provider = provider(builder.build(), readyProperties());
        String reference = "0123456789abcdef0123456789abcdef";
        String checkoutUrl = "https://pay.hubtel.com/sandbox-checkout-123";

        server.expect(requestTo("https://developers.hubtel.com/sandbox/v1/payproxyapi/items/initiate"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", org.hamcrest.Matchers.startsWith("Basic ")))
                .andExpect(jsonPath("$.totalAmount").value(45.50))
                .andExpect(jsonPath("$.clientReference").value(reference))
                .andExpect(jsonPath("$.callbackUrl").value(org.hamcrest.Matchers.containsString("/api/payments/callbacks/hubtel/" + reference + "/")))
                .andExpect(jsonPath("$.returnUrl").value(org.hamcrest.Matchers.containsString("attemptId=19")))
                .andRespond(withSuccess("""
                        {"responseCode":"0000","data":{"checkoutId":"checkout-123","checkoutUrl":"%s"}}
                        """.formatted(checkoutUrl), org.springframework.http.MediaType.APPLICATION_JSON));

        PaymentProviderResult result = provider.initiate(command(reference));

        assertEquals(PaymentAttemptStatus.PENDING, result.status());
        assertEquals(checkoutUrl, result.providerReference());
        assertEquals(checkoutUrl, provider.checkoutUrlFor(result.providerReference()));
        assertNotNull(provider.enabledMethods());
        assertEquals("HUBTEL_CHECKOUT", provider.enabledMethods().getFirst().methodCode());
    }

    @Test
    void confirmsOnlyMatchingPaidStatusAndLeavesUnpaidUnresolved() {
        RestClient.Builder builder = RestClient.builder();
        server = MockRestServiceServer.bindTo(builder).build();
        HubtelCheckoutProvider provider = provider(builder.build(), readyProperties());
        String reference = "0123456789abcdef0123456789abcdef";

        server.expect(requestTo("https://developers.hubtel.com/sandbox/v1/api-txnstatus/transactions/123456789/status?clientReference=" + reference))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withSuccess("""
                        {"responseCode":"0000","data":{"status":"Paid","clientReference":"%s","amount":45.50,"charges":0.75,"amountAfterCharges":44.75,"transactionId":"hubtel-txn-1"}}
                        """.formatted(reference), org.springframework.http.MediaType.APPLICATION_JSON));
        server.expect(requestTo("https://developers.hubtel.com/sandbox/v1/api-txnstatus/transactions/123456789/status?clientReference=" + reference))
                .andRespond(withSuccess("""
                        {"responseCode":"0000","data":{"status":"Unpaid","clientReference":"%s","amount":45.50}}
                        """.formatted(reference), org.springframework.http.MediaType.APPLICATION_JSON));

        PaymentProviderResult paid = provider.enquire(command(reference));
        assertEquals(PaymentAttemptStatus.SUCCESSFUL, paid.status());
        assertEquals(new BigDecimal("0.75"), paid.feeAmount());
        assertEquals(new BigDecimal("44.75"), paid.netSettlementAmount());
        PaymentProviderResult unpaid = provider.enquire(command(reference));
        assertEquals(PaymentAttemptStatus.PENDING, unpaid.status());
    }

    @Test
    void doesNotExposeCheckoutWhenSandboxConfigurationIsIncomplete() {
        RestClient client = RestClient.builder().build();
        HubtelCheckoutProvider provider = provider(client,
                new HubtelProperties(false, "", "", "", "", "", ""));

        assertTrue(provider.enabledMethods().isEmpty());
        assertNull(provider.checkoutUrlFor("https://evil.example/checkout"));
        assertFalse(provider.isValidCallbackSignature("ref", "not-a-signature"));
    }

    private HubtelCheckoutProvider provider(RestClient client, HubtelProperties properties) {
        HubtelCallbackSignature signature = new HubtelCallbackSignature(properties);
        return new HubtelCheckoutProvider(client, properties, signature);
    }

    private HubtelProperties readyProperties() {
        return new HubtelProperties(true, "sandbox-id", "sandbox-key", "123456789",
                "https://payments.example.test", "a-test-secret-that-is-at-least-32-characters-long",
                "http://localhost:5173/payment-return");
    }

    private PaymentProviderCommand command(String reference) {
        return new PaymentProviderCommand(19, reference, null, 81, new BigDecimal("45.50"),
                "GHS", "HUBTEL_CHECKOUT");
    }
}
