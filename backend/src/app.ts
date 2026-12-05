import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';

import { getSupabaseClient } from './infrastructure/supabase/supabaseClient';
import { BookRepository } from './infrastructure/repositories/BookRepository';
import { MemberRepository } from './infrastructure/repositories/MemberRepository';
import { BorrowRepository } from './infrastructure/repositories/BorrowRepository';
import { SupabaseAuthService } from './infrastructure/auth/SupabaseAuthService';

import { CreateBookUseCase } from './usecases/CreateBookUseCase';
import { GetAllBooksUseCase } from './usecases/GetAllBooksUseCase';
import { UpdateBookUseCase } from './usecases/UpdateBookUseCase';
import { DeleteBookUseCase } from './usecases/DeleteBookUseCase';
import { CreateMemberUseCase } from './usecases/CreateMemberUseCase';
import { GetAllMembersUseCase } from './usecases/GetAllMembersUseCase';
import { UpdateMemberUseCase } from './usecases/UpdateMemberUseCase';
import { DeleteMemberUseCase } from './usecases/DeleteMemberUseCase';
import { GetMemberBorrowHistoryUseCase } from './usecases/GetMemberBorrowHistoryUseCase';
import { BorrowBookUseCase } from './usecases/BorrowBookUseCase';
import { ReturnBookUseCase } from './usecases/ReturnBookUseCase';
import { GetAllBorrowsUseCase } from './usecases/GetAllBorrowsUseCase';
import { GetMyActiveBorrowsUseCase } from './usecases/GetMyActiveBorrowsUseCase';
import { GetMyBorrowHistoryUseCase } from './usecases/GetMyBorrowHistoryUseCase';
import { GetMemberLoanPeriodUseCase } from './usecases/GetMemberLoanPeriodUseCase';

import { BookController } from './controllers/BookController';
import { MemberController } from './controllers/MemberController';
import { BorrowController } from './controllers/BorrowController';
import { AuthController } from './controllers/AuthController';

import { StandardBorrowingStrategy } from './services/StandardBorrowingStrategy';
import { StudentBorrowingStrategy } from './services/StudentBorrowingStrategy';
import { PremiumBorrowingStrategy } from './services/PremiumBorrowingStrategy';
import { MemberTypeBorrowingStrategyResolver } from './services/MemberTypeBorrowingStrategyResolver';

import { CacheController, eventsQuerySchema, settingsBodySchema } from './controllers/CacheController';
import { CacheRegistry } from './cache/CacheRegistry';
import { CacheSettings } from './cache/CacheSettings';
import { createCacheProxy } from './cache/createCacheProxy';
import { EventHistoryCacheObserver } from './cache/events/EventHistoryCacheObserver';
import { LoggerCacheObserver } from './cache/events/LoggerCacheObserver';
import { StatsCacheObserver } from './cache/events/StatsCacheObserver';
import { BookCatalogFetcher } from './infrastructure/fetchers/BookCatalogFetcher';
import { MemberDirectoryFetcher } from './infrastructure/fetchers/MemberDirectoryFetcher';
import { SimulatedLatency } from './infrastructure/fetchers/SimulatedLatency';
import { InvalidatingBookRepository } from './infrastructure/repositories/invalidating/InvalidatingBookRepository';
import { InvalidatingMemberRepository } from './infrastructure/repositories/invalidating/InvalidatingMemberRepository';
import { SystemClock } from './infrastructure/time/SystemClock';

import { buildAuthMiddleware } from './middleware/authMiddleware';
import { requireRole } from './middleware/requireRole';
import { readNumber } from './util/readNumber';

const fastify = Fastify({ logger: true, disableRequestLogging: true });

const supabase = getSupabaseClient();

const cacheSettings = new CacheSettings({
  ttlMs: readNumber(process.env.CACHE_TTL_MS),
  maxEntries: readNumber(process.env.CACHE_MAX_ENTRIES),
});
const simulatedLatency = new SimulatedLatency(readNumber(process.env.SIMULATED_LATENCY_MS));
const cacheStats = new StatsCacheObserver();
const cacheHistory = new EventHistoryCacheObserver();
const cacheRegistry = new CacheRegistry();
const cacheInfrastructure = {
  settings: cacheSettings,
  clock: new SystemClock(),
  registry: cacheRegistry,
  observers: [new LoggerCacheObserver(fastify.log), cacheStats, cacheHistory],
};

const supabaseBookRepository = new BookRepository(supabase);
const supabaseMemberRepository = new MemberRepository(supabase);
const borrowRepository = new BorrowRepository(supabase);

const bookCatalog = createCacheProxy(
  'books',
  new BookCatalogFetcher(supabaseBookRepository, simulatedLatency),
  cacheInfrastructure
);
const memberDirectory = createCacheProxy(
  'members',
  new MemberDirectoryFetcher(supabaseMemberRepository, simulatedLatency),
  cacheInfrastructure
);

const bookRepository = new InvalidatingBookRepository(supabaseBookRepository, bookCatalog);
const memberRepository = new InvalidatingMemberRepository(supabaseMemberRepository, memberDirectory);
const authService = new SupabaseAuthService(supabase, memberRepository);

const borrowingStrategyResolver = new MemberTypeBorrowingStrategyResolver(
  new StandardBorrowingStrategy(),
  new StudentBorrowingStrategy(),
  new PremiumBorrowingStrategy()
);

const createBookUseCase = new CreateBookUseCase(bookRepository);
const getAllBooksUseCase = new GetAllBooksUseCase(bookCatalog);
const updateBookUseCase = new UpdateBookUseCase(bookRepository);
const deleteBookUseCase = new DeleteBookUseCase(bookRepository);

const createMemberUseCase = new CreateMemberUseCase(memberRepository);
const getAllMembersUseCase = new GetAllMembersUseCase(memberDirectory);
const updateMemberUseCase = new UpdateMemberUseCase(memberRepository);
const deleteMemberUseCase = new DeleteMemberUseCase(memberRepository);
const getMemberBorrowHistoryUseCase = new GetMemberBorrowHistoryUseCase(
  memberRepository,
  borrowRepository
);

const borrowBookUseCase = new BorrowBookUseCase(
  bookRepository,
  memberRepository,
  borrowRepository,
  borrowingStrategyResolver
);
const returnBookUseCase = new ReturnBookUseCase(bookRepository, borrowRepository);
const getAllBorrowsUseCase = new GetAllBorrowsUseCase(borrowRepository);
const getMyActiveBorrowsUseCase = new GetMyActiveBorrowsUseCase(borrowRepository);
const getMyBorrowHistoryUseCase = new GetMyBorrowHistoryUseCase(borrowRepository);
const getMemberLoanPeriodUseCase = new GetMemberLoanPeriodUseCase(
  memberRepository,
  borrowingStrategyResolver
);

const bookController = new BookController(
  createBookUseCase,
  getAllBooksUseCase,
  updateBookUseCase,
  deleteBookUseCase
);
const memberController = new MemberController(
  createMemberUseCase,
  getAllMembersUseCase,
  updateMemberUseCase,
  deleteMemberUseCase,
  getMemberBorrowHistoryUseCase
);
const borrowController = new BorrowController(
  borrowBookUseCase,
  returnBookUseCase,
  getAllBorrowsUseCase,
  getMyActiveBorrowsUseCase,
  getMyBorrowHistoryUseCase,
  getMemberLoanPeriodUseCase
);
const authController = new AuthController(authService);
const cacheController = new CacheController(
  cacheRegistry,
  cacheSettings,
  simulatedLatency,
  cacheStats,
  cacheHistory
);

const authMiddleware = buildAuthMiddleware(authService);
const staffOnly = { preHandler: [authMiddleware, requireRole('staff')] };
const memberOnly = { preHandler: [authMiddleware, requireRole('member')] };
const authOnly = { preHandler: [authMiddleware] };

const start = async () => {
  await fastify.register(cors, {
    origin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  });

  fastify.get('/health', async () => ({ status: 'ok' }));

  fastify.post('/auth/signup', (req, rep) => authController.signup(req, rep));

  fastify.get('/books', authOnly, (req, rep) => bookController.getAll(req, rep));
  fastify.post('/books', staffOnly, (req, rep) => bookController.create(req, rep));
  fastify.put('/books/:id', staffOnly, (req, rep) => bookController.update(req, rep));
  fastify.delete('/books/:id', staffOnly, (req, rep) => bookController.delete(req, rep));

  fastify.get('/members', staffOnly, (req, rep) => memberController.getAll(req, rep));
  fastify.get('/members/:id/borrows', staffOnly, (req, rep) =>
    memberController.borrowHistory(req, rep)
  );
  fastify.post('/members', staffOnly, (req, rep) => memberController.create(req, rep));
  fastify.put('/members/:id', staffOnly, (req, rep) => memberController.update(req, rep));
  fastify.delete('/members/:id', staffOnly, (req, rep) => memberController.delete(req, rep));

  fastify.post('/borrow', memberOnly, (req, rep) => borrowController.borrow(req, rep));
  fastify.get('/borrow/my', memberOnly, (req, rep) => borrowController.myActive(req, rep));
  fastify.get('/borrow/history', memberOnly, (req, rep) => borrowController.myHistory(req, rep));
  fastify.get('/borrow/period', memberOnly, (req, rep) =>
    borrowController.memberLoanPeriod(req, rep)
  );
  fastify.post('/return', memberOnly, (req, rep) => borrowController.return(req, rep));
  fastify.get('/borrows', staffOnly, (req, rep) => borrowController.report(req, rep));

  fastify.get('/cache', authOnly, (req, rep) => cacheController.overview(req, rep));
  fastify.get(
    '/cache/events',
    { ...authOnly, schema: { querystring: eventsQuerySchema } },
    (req, rep) => cacheController.events(req, rep)
  );
  fastify.get('/cache/entries', authOnly, (req, rep) => cacheController.entries(req, rep));
  fastify.put(
    '/cache/settings',
    { ...staffOnly, schema: { body: settingsBodySchema } },
    (req, rep) => cacheController.updateSettings(req, rep)
  );
  fastify.delete('/cache/stats', staffOnly, (req, rep) => cacheController.resetStats(req, rep));
  fastify.delete('/cache', staffOnly, (req, rep) => cacheController.clear(req, rep));
  fastify.delete('/cache/:source', staffOnly, (req, rep) => cacheController.clear(req, rep));

  const port = Number(process.env.PORT ?? 4000);
  try {
    await fastify.listen({ port, host: '0.0.0.0' });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
