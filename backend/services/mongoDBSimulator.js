import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_DIR = path.join(__dirname, '../data/mongodb-simulator');
const DB_FILE = path.join(DB_DIR, 'medisync.json');

// Ensure database directory exists
function ensureDBDir() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
    console.log(`✅ MongoDB Simulator: Database directory created`);
  }
}

// Initialize database
function initializeDB() {
  ensureDBDir();
  
  if (!fs.existsSync(DB_FILE)) {
    const initialDB = {
      collections: {
        emails: [],
        bills: [],
        medicines: [],
        users: [],
        notifications: [],
        transactions: [],
        pharmacies: [],
        doctors: []
      },
      lastUpdated: new Date().toISOString()
    };
    
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDB, null, 2));
    console.log(`✅ MongoDB Simulator: Database initialized at ${DB_FILE}`);
  }
}

// Read database
function readDB() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      initializeDB();
    }
    const data = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error('❌ Error reading database:', error.message);
    return { collections: {} };
  }
}

// Write database
function writeDB(db) {
  try {
    ensureDBDir();
    db.lastUpdated = new Date().toISOString();
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
    return true;
  } catch (error) {
    console.error('❌ Error writing database:', error.message);
    return false;
  }
}

// Generate MongoDB-like ID
function generateId() {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export const mongoDBSimulator = {
  /**
   * Get collection
   */
  collection(name) {
    return {
      /**
       * Insert one document
       */
      insertOne: async (doc) => {
        try {
          const db = readDB();
          if (!db.collections[name]) {
            db.collections[name] = [];
          }
          
          const docWithId = {
            _id: generateId(),
            ...doc,
            createdAt: new Date()
          };
          
          db.collections[name].push(docWithId);
          
          if (writeDB(db)) {
            console.log(`✅ MongoDB Simulator: Document inserted into ${name}`);
            return {
              insertedId: docWithId._id,
              acknowledged: true
            };
          } else {
            throw new Error('Failed to write to database');
          }
        } catch (error) {
          console.error(`❌ Error inserting into ${name}:`, error.message);
          throw error;
        }
      },

      /**
       * Insert many documents
       */
      insertMany: async (docs) => {
        try {
          const db = readDB();
          if (!db.collections[name]) {
            db.collections[name] = [];
          }
          
          const insertedIds = [];
          for (const doc of docs) {
            const docWithId = {
              _id: generateId(),
              ...doc,
              createdAt: new Date()
            };
            db.collections[name].push(docWithId);
            insertedIds.push(docWithId._id);
          }
          
          if (writeDB(db)) {
            console.log(`✅ MongoDB Simulator: ${docs.length} documents inserted into ${name}`);
            return {
              insertedIds: insertedIds,
              acknowledged: true
            };
          } else {
            throw new Error('Failed to write to database');
          }
        } catch (error) {
          console.error(`❌ Error inserting many into ${name}:`, error.message);
          throw error;
        }
      },

      /**
       * Find one document
       */
      findOne: async (query = {}, options = {}) => {
        try {
          const db = readDB();
          if (!db.collections[name]) {
            return null;
          }
          
          const doc = db.collections[name].find(d => {
            // Handle $or operator
            if (query.$or) {
              return query.$or.some(condition => {
                for (const key in condition) {
                  if (d[key] !== condition[key]) {
                    return false;
                  }
                }
                return true;
              });
            }
            
            // Handle regular query
            for (const key in query) {
              if (key === '$or') continue;
              if (d[key] !== query[key]) {
                return false;
              }
            }
            return true;
          });
          
          return doc || null;
        } catch (error) {
          console.error(`❌ Error finding in ${name}:`, error.message);
          return null;
        }
      },

      /**
       * Find documents (returns cursor-like object - synchronous)
       */
      find: (query = {}) => {
        try {
          const db = readDB();
          if (!db.collections[name]) {
            return {
              toArray: async () => [],
              sort: () => ({ skip: () => ({ limit: () => ({ toArray: async () => [] }) }) }),
              skip: () => ({ limit: () => ({ toArray: async () => [] }) }),
              limit: () => ({ toArray: async () => [] })
            };
          }
          
          const docs = db.collections[name].filter(d => {
            // Handle complex queries with operators AND $or
            for (const key in query) {
              if (key === '$or') continue;
              
              const queryValue = query[key];
              const docValue = d[key];
              
              // Handle operators like $gte, $lte, $gt, $lt, $eq, $ne, $in, $nin
              if (typeof queryValue === 'object' && queryValue !== null && !Array.isArray(queryValue)) {
                for (const operator in queryValue) {
                  const operandValue = queryValue[operator];
                  
                  switch (operator) {
                    case '$gte':
                      if (!(docValue >= operandValue)) return false;
                      break;
                    case '$lte':
                      if (!(docValue <= operandValue)) return false;
                      break;
                    case '$gt':
                      if (!(docValue > operandValue)) return false;
                      break;
                    case '$lt':
                      if (!(docValue < operandValue)) return false;
                      break;
                    case '$eq':
                      if (docValue !== operandValue) return false;
                      break;
                    case '$ne':
                      if (docValue === operandValue) return false;
                      break;
                    case '$in':
                      if (!Array.isArray(operandValue) || !operandValue.includes(docValue)) return false;
                      break;
                    case '$nin':
                      if (Array.isArray(operandValue) && operandValue.includes(docValue)) return false;
                      break;
                    default:
                      break;
                  }
                }
              } else {
                // Handle regular equality
                if (docValue !== queryValue) {
                  return false;
                }
              }
            }
            
            // Handle $or operator (must match at least one condition AND all other conditions)
            if (query.$or) {
              return query.$or.some(condition => {
                for (const key in condition) {
                  if (d[key] !== condition[key]) {
                    return false;
                  }
                }
                return true;
              });
            }
            
            return true;
          });
          
          // Return cursor-like object with chainable methods
          let sortedDocs = [...docs];
          let skipCount = 0;
          let limitCount = null;
          
          return {
            sort: (sortObj) => {
              const sortKey = Object.keys(sortObj)[0];
              const sortOrder = sortObj[sortKey];
              sortedDocs.sort((a, b) => {
                if (sortOrder === 1) {
                  return a[sortKey] > b[sortKey] ? 1 : -1;
                } else {
                  return a[sortKey] < b[sortKey] ? 1 : -1;
                }
              });
              return {
                skip: (count) => {
                  skipCount = count;
                  return {
                    limit: (count) => {
                      limitCount = count;
                      return {
                        toArray: async () => sortedDocs.slice(skipCount, skipCount + limitCount)
                      };
                    },
                    toArray: async () => sortedDocs.slice(skipCount)
                  };
                },
                limit: (count) => {
                  limitCount = count;
                  return {
                    toArray: async () => sortedDocs.slice(0, limitCount)
                  };
                },
                toArray: async () => sortedDocs
              };
            },
            skip: (count) => {
              skipCount = count;
              return {
                limit: (count) => {
                  limitCount = count;
                  return {
                    toArray: async () => sortedDocs.slice(skipCount, skipCount + limitCount)
                  };
                },
                toArray: async () => sortedDocs.slice(skipCount)
              };
            },
            limit: (count) => {
              limitCount = count;
              return {
                toArray: async () => sortedDocs.slice(0, limitCount)
              };
            },
            toArray: async () => sortedDocs
          };
        } catch (error) {
          console.error(`❌ Error finding in ${name}:`, error.message);
          return {
            toArray: async () => [],
            sort: () => ({ skip: () => ({ limit: () => ({ toArray: async () => [] }) }) }),
            skip: () => ({ limit: () => ({ toArray: async () => [] }) }),
            limit: () => ({ toArray: async () => [] })
          };
        }
      },

      /**
       * Update one document
       */
      updateOne: async (query = {}, update = {}) => {
        try {
          const db = readDB();
          if (!db.collections[name]) {
            db.collections[name] = [];
          }
          
          const index = db.collections[name].findIndex(d => {
            // Handle complex queries with operators
            for (const key in query) {
              const queryValue = query[key];
              const docValue = d[key];
              
              // Handle operators like $gte, $lte, $gt, $lt, $eq, $ne, $in, $nin
              if (typeof queryValue === 'object' && queryValue !== null && !Array.isArray(queryValue)) {
                for (const operator in queryValue) {
                  const operandValue = queryValue[operator];
                  
                  switch (operator) {
                    case '$gte':
                      if (!(docValue >= operandValue)) return false;
                      break;
                    case '$lte':
                      if (!(docValue <= operandValue)) return false;
                      break;
                    case '$gt':
                      if (!(docValue > operandValue)) return false;
                      break;
                    case '$lt':
                      if (!(docValue < operandValue)) return false;
                      break;
                    case '$eq':
                      if (docValue !== operandValue) return false;
                      break;
                    case '$ne':
                      if (docValue === operandValue) return false;
                      break;
                    case '$in':
                      if (!Array.isArray(operandValue) || !operandValue.includes(docValue)) return false;
                      break;
                    case '$nin':
                      if (Array.isArray(operandValue) && operandValue.includes(docValue)) return false;
                      break;
                    default:
                      break;
                  }
                }
              } else {
                // Handle regular equality
                if (docValue !== queryValue) {
                  return false;
                }
              }
            }
            return true;
          });
          
          if (index === -1) {
            return { matchedCount: 0, modifiedCount: 0 };
          }
          
          // Handle $inc operator
          if (update.$inc) {
            for (const key in update.$inc) {
              db.collections[name][index][key] = (db.collections[name][index][key] || 0) + update.$inc[key];
            }
          }
          
          // Handle $set operator
          if (update.$set) {
            for (const key in update.$set) {
              db.collections[name][index][key] = update.$set[key];
            }
          }
          
          if (writeDB(db)) {
            console.log(`✅ MongoDB Simulator: Document updated in ${name}`);
            return { matchedCount: 1, modifiedCount: 1 };
          } else {
            throw new Error('Failed to write to database');
          }
        } catch (error) {
          console.error(`❌ Error updating in ${name}:`, error.message);
          throw error;
        }
      },

      /**
       * Delete one document
       */
      deleteOne: async (query = {}) => {
        try {
          const db = readDB();
          if (!db.collections[name]) {
            return { deletedCount: 0 };
          }
          
          const index = db.collections[name].findIndex(d => {
            for (const key in query) {
              if (d[key] !== query[key]) {
                return false;
              }
            }
            return true;
          });
          
          if (index === -1) {
            return { deletedCount: 0 };
          }
          
          db.collections[name].splice(index, 1);
          
          if (writeDB(db)) {
            console.log(`✅ MongoDB Simulator: Document deleted from ${name}`);
            return { deletedCount: 1 };
          } else {
            throw new Error('Failed to write to database');
          }
        } catch (error) {
          console.error(`❌ Error deleting from ${name}:`, error.message);
          throw error;
        }
      },

      /**
       * Count documents
       */
      countDocuments: async (query = {}) => {
        try {
          const db = readDB();
          if (!db.collections[name]) {
            return 0;
          }
          
          const count = db.collections[name].filter(d => {
            for (const key in query) {
              if (d[key] !== query[key]) {
                return false;
              }
            }
            return true;
          }).length;
          
          return count;
        } catch (error) {
          console.error(`❌ Error counting in ${name}:`, error.message);
          return 0;
        }
      }
    };
  },

  /**
   * Create collection (no-op in simulator)
   */
  createCollection: async (name, options = {}) => {
    const db = readDB();
    if (!db.collections[name]) {
      db.collections[name] = [];
      writeDB(db);
      console.log(`✅ MongoDB Simulator: Collection ${name} created`);
    }
  },

  /**
   * Get database statistics
   */
  getStats: () => {
    const db = readDB();
    const stats = {};
    
    for (const [collName, docs] of Object.entries(db.collections)) {
      stats[collName] = docs.length;
    }
    
    return {
      collections: stats,
      lastUpdated: db.lastUpdated,
      dbFile: DB_FILE
    };
  },

  /**
   * Initialize database
   */
  initialize: () => {
    console.log('🔧 Initializing MongoDB Simulator...');
    initializeDB();
    console.log('✅ MongoDB Simulator initialized');
  }
};

export default mongoDBSimulator;
