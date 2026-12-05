import { IUseCase } from '../domain/interfaces/IUseCase';
import { IDataFetcher } from '../domain/interfaces/IDataFetcher';
import { MemberFilter } from '../domain/interfaces/IMemberRepository';
import { PagedList } from '../domain/PagedList';
import { Member } from '../domain/entities/Member';

export class GetAllMembersUseCase implements IUseCase<MemberFilter, Promise<PagedList<Member>>> {
  constructor(private readonly memberDirectory: IDataFetcher<MemberFilter, PagedList<Member>>) {}

  execute(filter: MemberFilter): Promise<PagedList<Member>> {
    return this.memberDirectory.fetch(filter);
  }
}
