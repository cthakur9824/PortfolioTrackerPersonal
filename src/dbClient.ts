import path from 'path';
import fs from 'fs';
import pg from 'pg';
import Database from 'better-sqlite3';
import { STOCK_FUNDAMENTALS_DATABASE } from './data/mockHoldings';

// Adapter Interface
export interface DatabaseAdapter {
  query<T = any>(text: string, params?: any[]): Promise<T[]>;
  exec(text: string): Promise<void>;
  close(): Promise<void>;
}

// Postgres Pool Adapter
class PostgresAdapter implements DatabaseAdapter {
  private pool: pg.Pool;
  constructor(connectionString: string) {
    this.pool = new pg.Pool({ connectionString });
  }
  async query<T = any>(text: string, params?: any[]): Promise<T[]> {
    const res = await this.pool.query(text, params);
    return res.rows;
  }
  async exec(text: string): Promise<void> {
    await this.pool.query(text);
  }
  async close(): Promise<void> {
    await this.pool.end();
  }
}

// SQLite Adapter using better-sqlite3
class SQLiteAdapter implements DatabaseAdapter {
  private db: Database.Database;
  constructor(filepath: string) {
    this.db = new Database(filepath);
  }
  async query<T = any>(text: string, params?: any[]): Promise<T[]> {
    // Translate $1, $2 placeholders to ? for SQLite compatibility
    let sql = text;
    sql = sql.replace(/\$\d+/g, '?');
    
    const stmt = this.db.prepare(sql);
    const safeParams = params || [];
    
    if (stmt.reader) {
      return stmt.all(safeParams) as T[];
    } else {
      stmt.run(safeParams);
      return [] as T[];
    }
  }
  async exec(text: string): Promise<void> {
    this.db.exec(text);
  }
  async close(): Promise<void> {
    this.db.close();
  }
}

// Initialize Adapter based on environment variables
let db: DatabaseAdapter;
const dbUrl = process.env.DATABASE_URL;

if (dbUrl) {
  console.log('Connecting to PostgreSQL database...');
  db = new PostgresAdapter(dbUrl);
} else {
  const dbPath = path.join(process.cwd(), 'portfolio.db');
  console.log(`Connecting to SQLite database at ${dbPath}...`);
  db = new SQLiteAdapter(dbPath);
}

export async function initSchema() {
  // 1. Users
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(100) PRIMARY KEY,
      email VARCHAR(255) UNIQUE NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  
  // 2. Broker connections
  await db.exec(`
    CREATE TABLE IF NOT EXISTS broker_connections (
      id VARCHAR(100) PRIMARY KEY,
      user_id VARCHAR(100) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      provider VARCHAR(50) NOT NULL,
      status VARCHAR(50) DEFAULT 'connected',
      account_name VARCHAR(100),
      encrypted_credentials TEXT,
      last_synced_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 3. Holdings
  await db.exec(`
    CREATE TABLE IF NOT EXISTS holdings (
      id VARCHAR(100) PRIMARY KEY,
      user_id VARCHAR(100) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      broker_connection_id VARCHAR(100) REFERENCES broker_connections(id) ON DELETE SET NULL,
      ticker VARCHAR(10) NOT NULL,
      name VARCHAR(150) NOT NULL,
      provider VARCHAR(50) NOT NULL,
      shares NUMERIC(15, 6) NOT NULL,
      avg_cost NUMERIC(15, 4) NOT NULL,
      current_price NUMERIC(15, 4) NOT NULL,
      market_value NUMERIC(15, 4) NOT NULL,
      unrealized_gain NUMERIC(15, 4) NOT NULL,
      unrealized_gain_percent NUMERIC(10, 4) NOT NULL,
      daily_change_percent NUMERIC(10, 4) DEFAULT 0,
      sector VARCHAR(100) NOT NULL,
      market_cap_category VARCHAR(50) DEFAULT 'Large',
      risk_level VARCHAR(50) DEFAULT 'Moderate',
      asset_type VARCHAR(50) DEFAULT 'Equity',
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 4. Stock fundamentals
  await db.exec(`
    CREATE TABLE IF NOT EXISTS stock_fundamentals (
      ticker VARCHAR(10) PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      sector VARCHAR(100) NOT NULL,
      revenue VARCHAR(50),
      revenue_growth NUMERIC(10, 2),
      eps NUMERIC(10, 4),
      eps_growth NUMERIC(10, 2),
      fcf VARCHAR(50),
      net_margin NUMERIC(10, 2),
      debt_to_equity NUMERIC(10, 2),
      cash_position VARCHAR(50),
      pe_ratio NUMERIC(10, 2),
      forward_pe NUMERIC(10, 2),
      ps_ratio NUMERIC(10, 2),
      ev_ebitda NUMERIC(10, 2),
      peg_ratio NUMERIC(10, 2),
      dividend_yield NUMERIC(10, 2),
      dividend_safety VARCHAR(50),
      earnings_date VARCHAR(50),
      technical_trend VARCHAR(50),
      rsi NUMERIC(10, 2),
      moving_average_50d NUMERIC(15, 4),
      moving_average_200d NUMERIC(15, 4),
      sentiment VARCHAR(50),
      news_catalyst TEXT,
      risk_factors TEXT,
      last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 5. Analyst recommendations
  await db.exec(`
    CREATE TABLE IF NOT EXISTS analyst_recommendations (
      id VARCHAR(100) PRIMARY KEY,
      ticker VARCHAR(10) NOT NULL REFERENCES stock_fundamentals(ticker) ON DELETE CASCADE,
      user_id VARCHAR(100) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      rating VARCHAR(30) NOT NULL,
      confidence_score INTEGER NOT NULL,
      bull_case TEXT,
      bear_case TEXT,
      key_risks TEXT,
      suggested_action TEXT,
      reasoning TEXT,
      analyzed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // 6. Daily snapshots
  await db.exec(`
    CREATE TABLE IF NOT EXISTS daily_portfolio_snapshots (
      id VARCHAR(100) PRIMARY KEY,
      user_id VARCHAR(100) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      snapshot_date DATE NOT NULL,
      total_equity NUMERIC(15, 4) NOT NULL,
      unrealized_gain_loss NUMERIC(15, 4) NOT NULL,
      cash_balance NUMERIC(15, 4) DEFAULT 0.00
    );
  `);
  // Seeding initial fundamentals if empty
  try {
    const countRes = await db.query('SELECT COUNT(*) as count FROM stock_fundamentals');
    const count = Number(countRes[0]?.count || 0);
    if (count === 0) {
      console.log('Seeding stock_fundamentals table with default database...');
      for (const [ticker, f] of Object.entries(STOCK_FUNDAMENTALS_DATABASE)) {
        await db.query(
          `INSERT INTO stock_fundamentals (
            ticker, name, sector, revenue, revenue_growth, eps, eps_growth, fcf, net_margin,
            debt_to_equity, cash_position, pe_ratio, forward_pe, ps_ratio, ev_ebitda, peg_ratio,
            dividend_yield, dividend_safety, earnings_date, technical_trend, rsi,
            moving_average_50d, moving_average_200d, sentiment, news_catalyst, risk_factors
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26)`,
          [
            ticker, f.name, f.sector, f.revenue, f.revenueGrowth, f.eps, f.epsGrowth, f.fcf, f.netMargin,
            f.debtToEquity, f.cashPosition, f.peRatio, f.forwardPe, f.psRatio, f.evEbitda, f.pegRatio,
            f.dividendYield, f.dividendSafety, f.earningsDate, f.technicalTrend, f.rsi,
            f.movingAverage50D, f.movingAverage200D, f.sentiment, f.newsCatalyst, JSON.stringify(f.riskFactors)
          ]
        );
      }
    }
  } catch (seedErr) {
    console.error('Failed to seed stock_fundamentals, continuing:', seedErr);
  }
  
  console.log('Database tables successfully initialized.');
}

export { db };
