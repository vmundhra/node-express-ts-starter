import mongoose, { Schema } from 'mongoose';

import setupTestDB from '../../utils/setupTestDB';
import paginate from '../../../src/utils/paginate';

const projectSchema = Schema.create({
  name: {
    type: String,
    required: true,
  },
});

projectSchema.virtual('tasks', {
  ref: 'Task',
  localField: '_id',
  foreignField: 'project',
});

const Project = mongoose.model('Project', projectSchema);

const taskSchema = Schema.create({
  name: {
    type: String,
    required: true,
  },
  project: {
    type: Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
  },
});

const Task = mongoose.model('Task', taskSchema);

/* for deep populate test */

interface IndustryDoc {
  _id: mongoose.Types.ObjectId;
  name: string;
}

interface CompanyDoc {
  _id: mongoose.Types.ObjectId;
  name: string;
  industry: mongoose.Types.ObjectId;
}

interface ProgramDoc {
  _id: mongoose.Types.ObjectId;
  title: string;
}

interface ProjectDoc {
  _id: mongoose.Types.ObjectId;
  name: string;
}

interface TaskDoc {
  _id: mongoose.Types.ObjectId;
  name: string;
  project: mongoose.Types.ObjectId;
}

// Create structural schemas for our relationships
const industrySchema = Schema.create({ name: String });
const Industry = mongoose.model('Industry', industrySchema);

const companySchema = Schema.create({
  name: String,
  industry: { type: Schema.Types.ObjectId, ref: 'Industry' },
});
const Company = mongoose.model('Company', companySchema);

const userSchema = Schema.create({
  name: String,
  company: { type: Schema.Types.ObjectId, ref: 'Company' },
});
const User = mongoose.model('User', userSchema);

// Arrange: Create a second independent lookup field rule to test multi-path parsing
const programSchema = Schema.create({ title: String });
const Program = mongoose.model('Program', programSchema);

const personSchema = Schema.create({
  name: String,
  company: { type: Schema.Types.ObjectId, ref: 'Company' },
  program: { type: Schema.Types.ObjectId, ref: 'Program' },
});
const Person = mongoose.model('Person', personSchema);

setupTestDB();

describe('paginate helper', () => {
  describe('default options', () => {
    test('should use default pagination options when options are omitted', async () => {
      await Project.create({ name: 'Project One' });

      const result = await paginate(Project, {});

      expect(result.items).toHaveLength(1);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
      expect(result.totalPages).toBe(1);
      expect(result.totalItems).toBe(1);
    });
  });

  describe('populate option', () => {
    test('should populate the specified data fields', async () => {
      const project = await Project.create({ name: 'Project One' });
      const task = await Task.create({
        name: 'Task One',
        project: project._id,
      });

      const taskPages = await paginate(Task, { _id: task._id }, { populate: 'project' });
      const firstTask = taskPages.items[0] as unknown as TaskDoc & { project: ProjectDoc };

      expect(taskPages.items).toHaveLength(1);
      expect(firstTask.project).toHaveProperty('_id', project._id);
    });

    test('should populate nested fields', async () => {
      const project = await Project.create({ name: 'Project One' });
      const task = await Task.create({
        name: 'Task One',
        project: project._id,
      });

      const projectPages = await paginate(Project, { _id: project._id }, { populate: 'tasks.project' });
      const firstProject = projectPages.items[0] as unknown as ProjectDoc & {
        tasks: (TaskDoc & { project: ProjectDoc })[];
      };
      const { tasks } = firstProject;

      expect(tasks).toHaveLength(1);
      expect(tasks[0]).toHaveProperty('_id', task._id);
      expect(tasks[0]?.project).toHaveProperty('_id', project._id);
    });
  });

  describe('deep populate option', () => {
    test('should deeply populate documents down multiple nesting levels', async () => {
      // Arrange: Set up relational seed records
      const techIndustry = await Industry.create({ name: 'Technology' });
      const appleCompany = await Company.create({
        name: 'Apple',
        industry: techIndustry._id,
      });
      await User.create({
        name: 'Steve Jobs',
        company: appleCompany._id,
      });

      // Act: Trigger pagination request using a dot-notated populate path
      // This tells the helper to populate 'company', and then populate 'industry' inside that company
      const userPages = await paginate(User, {}, { populate: 'company.industry' });
      const targetUser = userPages.items[0] as unknown as {
        company: CompanyDoc & { industry: IndustryDoc };
      };

      // Assert: Validate that our reduction layer successfully mapped deep data hooks
      expect(userPages.items).toHaveLength(1);
      // Level 1 validation (User -> Company)
      expect(targetUser.company).toBeDefined();
      expect(targetUser.company).toHaveProperty('_id', appleCompany._id);
      expect(targetUser.company.name).toBe('Apple');
      // Level 2 validation (Company -> Industry)
      expect(targetUser.company.industry).toBeDefined();
      expect(targetUser.company.industry.name).toBe('Technology');
    });

    test('should cleanly handle comma-separated mixed population fields', async () => {
      const techIndustry = await Industry.create({ name: 'AI' });
      const openai = await Company.create({
        name: 'OpenAI',
        industry: techIndustry._id,
      });
      const chatgpt = await Program.create({ title: 'ChatGPT App' });

      await Person.create({
        name: 'Sam Altman',
        company: openai._id,
        program: chatgpt._id,
      });

      // Act: Send two paths separated by a comma (one deep nested, one shallow)
      const result = await paginate(Person, {}, { populate: 'company.industry,program' });

      // Assert: Verify both query contexts successfully hydrated
      const person = result.items[0] as unknown as {
        company: CompanyDoc & { industry: IndustryDoc };
        program: ProgramDoc;
      };
      expect(person.company.industry.name).toBe('AI');
      expect(person.program.title).toBe('ChatGPT App');
    });
  });
});
