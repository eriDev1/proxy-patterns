import { IDataFetcher } from '../../domain/interfaces/IDataFetcher';
import { IMemberRepository, MemberFilter } from '../../domain/interfaces/IMemberRepository';
import { PagedList } from '../../domain/PagedList';
import { Member } from '../../domain/entities/Member';
import { SimulatedLatency } from './SimulatedLatency';

export class MemberDirectoryFetcher implements IDataFetcher<MemberFilter, PagedList<Member>> {
  constructor(
    private readonly memberRepository: IMemberRepository,
    private readonly latency: SimulatedLatency
  ) {}

  async fetch(filter: MemberFilter): Promise<PagedList<Member>> {
    await this.latency.wait();
    return this.memberRepository.findAll(filter);
  }
}
