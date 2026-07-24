import { FilterQuery, Model, QueryOptions, UpdateQuery } from 'mongoose';

/**
 * Generic repository implementing the data-access layer of the
 * clean architecture. Services depend on repositories, never on
 * Mongoose models directly, which keeps persistence swappable.
 */
export class BaseRepository<T> {
  constructor(protected readonly model: Model<T>) {}

  create(data: Partial<T>) { return this.model.create(data); }
  findById(id: string) { return this.model.findById(id); }
  findOne(filter: FilterQuery<T>) { return this.model.findOne(filter); }
  find(filter: FilterQuery<T>, options: QueryOptions = {}) { return this.model.find(filter, null, options); }
  count(filter: FilterQuery<T>) { return this.model.countDocuments(filter); }
  updateById(id: string, update: UpdateQuery<T>) { return this.model.findByIdAndUpdate(id, update, { new: true }); }
  deleteById(id: string) { return this.model.findByIdAndDelete(id); }
}
