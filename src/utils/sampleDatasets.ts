export interface SampleDatasetSpec {
  id: string;
  title: string;
  domain: string;
  fileName: string;
  description: string;
  csvContent: string;
}

export const SAMPLE_DATASETS: SampleDatasetSpec[] = [
  {
    id: "telecom-churn",
    title: "Telecom Subscription Churn",
    domain: "Customer Retention",
    fileName: "telecom_churn_sample.csv",
    description: "24 subscriber records with tenure, contract type, monthly charges, support tickets, and churn status.",
    csvContent: `customer_id,signup_date,plan_tier,contract_type,tenure_months,monthly_charges,total_charges,support_tickets_90d,autopay_enabled,region_code,churned
CUST-1001,2023-02-14,Pro,Month-to-month,14,$89.50,1253.00,4,No,WEST,Yes
CUST-1002,2021-08-03,Enterprise,Two year,40,149.00,5960.00,0,Yes,EAST,No
CUST-1003,2024-01-19,Basic,Month-to-month,3,39.99,119.97,3,No,SOUTH,Yes
CUST-1004,2022-05-22,Pro,One year,28,94.00,2632.00,1,Yes,NORTH,No
CUST-1005,2024-03-01,Basic,Month-to-month,2,42.50,N/A,5,No,WEST,Yes
CUST-1006,2020-11-11,Enterprise,Two year,49,159.00,7791.00,1,Yes,EAST,No
CUST-1007,2023-07-08,Pro,Month-to-month,10,85.00,850.00,2,No,SOUTH,Yes
CUST-1008,2022-09-30,Pro,One year,24,91.25,2190.00,0,Yes,WEST,No
CUST-1009,2023-11-05,Basic,Month-to-month,6,44.00,264.00,3,No,NORTH,Yes
CUST-1010,2021-04-17,Enterprise,Two year,44,165.00,7260.00,0,Yes,SOUTH,No
CUST-1011,2023-06-12,Pro,Month-to-month,11,88.00,,4,No,EAST,Yes
CUST-1012,2022-01-25,Basic,One year,32,45.00,1440.00,1,Yes,NORTH,No
CUST-1013,2024-02-09,Pro,Month-to-month,4,92.00,368.00,6,No,WEST,Yes
CUST-1014,2021-12-03,Enterprise,Two year,37,154.00,5698.00,1,Yes,EAST,No
CUST-1015,2023-04-28,Basic,Month-to-month,13,41.50,539.50,2,Yes,SOUTH,No
CUST-1016,2022-07-14,Pro,One year,26,89.50,2327.00,0,Yes,WEST,No
CUST-1017,2024-04-02,Basic,Month-to-month,1,39.99,39.99,2,No,NORTH,Yes
CUST-1018,2020-06-21,Enterprise,Two year,54,172.00,9288.00,0,Yes,EAST,No
CUST-1019,2023-09-18,Pro,Month-to-month,8,96.00,768.00,4,No,SOUTH,Yes
CUST-1020,2022-11-29,Basic,One year,22,46.00,1012.00,1,Yes,NORTH,No
CUST-1021,2023-01-07,Pro,Month-to-month,16,87.50,1400.00,3,No,WEST,Yes
CUST-1021,2023-01-07,Pro,Month-to-month,16,87.50,1400.00,3,No,WEST,Yes
CUST-1022,2021-10-15,Enterprise,Two year,39,149.00,5811.00,0,Yes,SOUTH,No
CUST-1023,2023-08-22,Basic,Month-to-month,9,43.00,387.00,2,No,EAST,No`,
  },
  {
    id: "retail-demand",
    title: "Retail Store Sales & Demand",
    domain: "Demand Forecasting",
    fileName: "retail_daily_sales_sample.csv",
    description: "Daily store revenue, promotional flags, weather conditions, foot traffic, and unit sales.",
    csvContent: `date,store_id,category,promo_active,holiday_flag,avg_temp_c,foot_traffic,discount_pct,units_sold,gross_revenue,currency
2025-01-01,STR-01,Electronics,Yes,Yes,6.2,1420,15,112,24640.00,USD
2025-01-02,STR-01,Electronics,No,No,5.8,890,0,54,12960.00,USD
2025-01-03,STR-01,Electronics,No,No,7.1,910,0,58,13920.00,USD
2025-01-04,STR-01,Electronics,Yes,No,8.4,1350,10,96,21120.00,USD
2025-01-05,STR-01,Electronics,Yes,No,9.0,1490,10,104,22880.00,USD
2025-01-01,STR-02,Home Goods,Yes,Yes,14.5,1180,20,165,11880.00,USD
2025-01-02,STR-02,Home Goods,No,No,15.2,720,0,82,6560.00,USD
2025-01-03,STR-02,Home Goods,No,No,16.0,745,0,88,7040.00,USD
2025-01-04,STR-02,Home Goods,Yes,No,15.8,1090,15,142,10224.00,USD
2025-01-05,STR-02,Home Goods,Yes,No,14.9,1210,15,156,11232.00,USD
2025-01-06,STR-01,Electronics,No,No,6.5,840,0,49,11760.00,USD
2025-01-07,STR-01,Electronics,No,No,4.2,780,0,44,10560.00,USD
2025-01-08,STR-01,Electronics,Yes,No,5.1,,15,89,19580.00,USD
2025-01-09,STR-01,Electronics,No,No,6.9,865,0,53,12720.00,USD
2025-01-10,STR-01,Electronics,Yes,No,7.8,1310,12,92,20240.00,USD
2025-01-06,STR-02,Home Goods,No,No,13.4,690,0,75,6000.00,USD
2025-01-07,STR-02,Home Goods,No,No,12.8,650,0,71,5680.00,USD
2025-01-08,STR-02,Home Goods,Yes,No,13.9,1020,15,134,9648.00,USD
2025-01-09,STR-02,Home Goods,No,No,14.7,730,0,85,6800.00,USD
2025-01-10,STR-02,Home Goods,Yes,No,15.4,1150,20,161,11592.00,USD`,
  },
  {
    id: "housing-valuation",
    title: "Residential Property Valuation",
    domain: "Real Estate Pricing",
    fileName: "housing_valuation_sample.csv",
    description: "Property attributes including square footage, bedrooms, build year, neighborhood, and sale price.",
    csvContent: `listing_id,neighborhood,sqft_living,lot_sqft,bedrooms,bathrooms,year_built,condition_rating,has_garage,days_on_market,sale_price
MLS-8810,Oakridge,2140,6800,3,2.5,2004,4,Yes,18,545000
MLS-8811,Downtown,1180,1800,2,1.5,1988,3,No,34,398000
MLS-8812,Lakeside,3420,11200,4,3.5,2018,5,Yes,9,915000
MLS-8813,Meadowbrook,1760,5400,3,2.0,1996,3,Yes,27,432000
MLS-8814,Oakridge,2480,7200,4,2.5,2010,4,Yes,14,612000
MLS-8815,Downtown,940,1400,1,1.0,1975,2,No,52,315000
MLS-8816,Lakeside,3890,14500,5,4.0,2021,5,Yes,11,1120000
MLS-8817,Meadowbrook,1520,4900,3,2.0,1991,3,Yes,31,389000
MLS-8818,Oakridge,1980,6100,3,2.0,2001,4,Yes,21,495000
MLS-8819,Northgate,2750,8300,4,3.0,2015,4,Yes,16,685000
MLS-8820,Northgate,2290,7100,4,2.5,2008,4,Yes,20,578000
MLS-8821,Downtown,1340,2100,2,2.0,2012,4,No,19,465000
MLS-8822,Meadowbrook,1610,,3,1.5,1984,3,Yes,41,372000
MLS-8823,Lakeside,3150,9800,4,3.0,2016,5,Yes,12,845000
MLS-8824,Northgate,2540,7900,4,2.5,2011,4,Yes,17,640000
MLS-8825,Oakridge,1890,5900,3,2.0,1999,3,Yes,25,472000
MLS-8826,Downtown,1080,1500,2,1.0,1980,2,No,48,342000
MLS-8827,Lakeside,4210,16200,5,4.5,2022,5,Yes,8,1285000`,
  },
];
