import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import * as events from 'aws-cdk-lib/aws-events';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import * as path from 'path';

export class CrashAlertStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const fn = new NodejsFunction(this, 'CheckPriceFunction', {
      entry: path.join(__dirname, '..', 'lambda', 'check-price.ts'),
      handler: 'handler',
      runtime: lambda.Runtime.NODEJS_24_X,
      architecture: lambda.Architecture.ARM_64,
      memorySize: 256,
      timeout: cdk.Duration.seconds(60),
      environment: {
        LINE_CHANNEL_ACCESS_TOKEN_PARAM:
          '/crash-alert/line-channel-access-token',
        LINE_USER_ID_PARAM: '/crash-alert/line-user-id',
        TICKER_SYMBOL: 'ACWI',
        DROP_THRESHOLD_PERCENT: '8',
        LOOKBACK_DAYS: '45',
      },
      bundling: {
        minify: true,
        target: 'node24',
        externalModules: ['@aws-sdk/*'],
      },
    });

    fn.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ['ssm:GetParameter'],
        resources: [
          `arn:aws:ssm:${this.region}:${this.account}:parameter/crash-alert/*`,
        ],
      }),
    );

    // 平日 19:00 JST (= 10:00 UTC)
    const rule = new events.Rule(this, 'DailyCheckRule', {
      schedule: events.Schedule.cron({
        minute: '0',
        hour: '10',
        weekDay: 'MON-FRI',
      }),
    });
    rule.addTarget(new targets.LambdaFunction(fn));

    new cdk.CfnOutput(this, 'FunctionName', {
      value: fn.functionName,
    });
  }
}
