package org.acme.rest;

import io.quarkus.hibernate.orm.rest.data.panache.PanacheEntityResource;
import io.quarkus.rest.data.panache.ResourceProperties;
import org.acme.entity.Holding;

@ResourceProperties(path = "/admin/holdings")
public interface HoldingAdminResource
    extends PanacheEntityResource<Holding, Long> {
}