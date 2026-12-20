// [logo file, name, official docs]
export const stack = [
	['databricks', 'Databricks', 'https://docs.databricks.com/'],
	['sql', 'SQL', 'https://www.postgresql.org/docs/current/sql.html'],
	['python', 'Python', 'https://docs.python.org/3/'],
	['r', 'R', 'https://cran.r-project.org/manuals.html'],
	['apachekafka', 'Kafka', 'https://kafka.apache.org/documentation/'],
	['apacheairflow', 'Airflow', 'https://airflow.apache.org/docs/'],
	['terraform', 'Terraform', 'https://developer.hashicorp.com/terraform/docs'],
	['snowflake', 'Snowflake', 'https://docs.snowflake.com/'],
	['dbt', 'dbt', 'https://docs.getdbt.com/'],
];
export const find = (name: string) => stack.find((tool) => tool[1] === name)!;

export const logo = (file: string) => `--logo: url("/logos/${file}.svg")`;

// The path data takes through a platform, and the tools used at each step.
export const stages = [
	{ id: 'ingest', tag: 'batch + stream', note: 'Airflow runs the scheduled loads. Kafka carries events as they arrive.', title: 'Ingest', text: 'Bring data in, on a schedule or as it happens.', tools: ['Kafka', 'Airflow'] },
	{ id: 'transform', tag: 'tested', note: 'Models live in version control and are tested before anyone reads them.', title: 'Transform', text: 'Store it, clean it and model it, with tests.', tools: ['Databricks', 'Snowflake', 'dbt', 'SQL'] },
	{ id: 'analyse', tag: 'notebooks', note: 'Python and R read the modelled tables, not the raw ones.', title: 'Analyse', text: 'Turn it into answers and models.', tools: ['Python', 'R'] },
	{ id: 'infrastructure', tag: 'as code', note: 'Environments are reviewed like any other change.', title: 'Infrastructure', text: 'Define all of it as code, so it can be rebuilt.', tools: ['Terraform'] },
];
