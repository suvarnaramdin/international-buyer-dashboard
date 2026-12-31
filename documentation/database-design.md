# Database Design

Tables:

- `users`: application accounts
- `buyers`: managed buyer records
- `research_records`: manually researched prospects
- `api_integrations`: provider configuration
- `sync_logs`: synchronization outcomes
- `outreach_records`: communication history linked to buyers

The SQLAlchemy models use primary keys, foreign keys, indexes, timestamps, and a unique email constraint for buyers.
