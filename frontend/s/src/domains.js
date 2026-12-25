/** Prebuilt logistics and supply chain domains; ids match AGENT_PRESETS in the ML backend. */
export const DOMAIN_GROUPS = {
  logistics: {
    label: "Logistics",
    domains: [
      { id: "logistics_carriers", label: "Carriers" },
      { id: "logistics_lanes", label: "Lanes" },
      { id: "logistics_warehouses", label: "Warehouses" },
    ],
  },
  supply: {
    label: "Supply chain",
    domains: [
      { id: "supply_chain_suppliers", label: "Suppliers" },
      { id: "supply_chain_materials", label: "Materials" },
      { id: "supply_chain_skus", label: "SKUs" },
    ],
  },
};
