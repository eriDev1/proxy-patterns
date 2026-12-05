import { IMemberRepository, MemberFilter } from '../../../domain/interfaces/IMemberRepository';
import { ICacheInvalidator } from '../../../domain/interfaces/ICacheInvalidator';
import { PagedList } from '../../../domain/PagedList';
import { Member } from '../../../domain/entities/Member';

export class InvalidatingMemberRepository implements IMemberRepository {
  constructor(
    private readonly inner: IMemberRepository,
    private readonly cache: ICacheInvalidator
  ) {}

  findById(id: string): Promise<Member | undefined> {
    return this.inner.findById(id);
  }

  findAll(filter: MemberFilter): Promise<PagedList<Member>> {
    return this.inner.findAll(filter);
  }

  async create(member: Member): Promise<Member> {
    const created = await this.inner.create(member);
    this.cache.invalidate();
    return created;
  }

  async update(member: Member): Promise<Member> {
    const updated = await this.inner.update(member);
    this.cache.invalidate();
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const deleted = await this.inner.delete(id);
    this.cache.invalidate();
    return deleted;
  }
}
