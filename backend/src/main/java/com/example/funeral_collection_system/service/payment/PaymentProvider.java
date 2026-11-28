package com.example.funeral_collection_system.service.payment;

import com.example.funeral_collection_system.dto.PaymentMethodOption;

import java.util.List;

/**
 * Provider-specific code plugs into this interface. Implementations must keep secrets
 * out of responses and logs, report SUCCESSFUL or FAILED only after trustworthy provider
 * confirmation, and treat timeouts or ambiguous responses as UNKNOWN.
 */
public interface PaymentProvider {

    String providerCode();

    /** Return only methods and currencies that are enabled for this deployment. */
    List<PaymentMethodOption> enabledMethods();

    /** Initiate using the already-persisted internal payment reference. */
    PaymentProviderResult initiate(PaymentProviderCommand command) throws Exception;

    /** Ask the provider for the latest status using available internal/provider references. */
    PaymentProviderResult enquire(PaymentProviderCommand command) throws Exception;

    /** Optional hosted checkout URL retained for safe idempotent retries. */
    default String checkoutUrlFor(String providerReference) {
        return null;
    }
}
