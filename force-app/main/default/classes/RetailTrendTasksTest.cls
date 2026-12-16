@isTest
private class RetailTrendTasksTest {
    private static Map<String,Object> invoke(String op,String reason) {
        String result=RetailTrendTasks.review('梅田','ホットコーヒー',op,reason,129,6,0,48);
        return (Map<String,Object>)JSON.deserializeUntyped(result);
    }
    @isTest static void reviewLifecycle() {
        System.assertEquals(null,invoke('read',''));
        System.assertEquals(false,invoke('create','納品前不足').get('done'));
        invoke('create','納品前不足');
        System.assertEquals(1,[SELECT COUNT() FROM Task WHERE Subject LIKE '[RT-UAT] %']);
        Task row=[SELECT OwnerId,Priority,ActivityDate FROM Task WHERE Subject LIKE '[RT-UAT] %' LIMIT 1];
        System.assertEquals(UserInfo.getUserId(),row.OwnerId);
        System.assertEquals('High',row.Priority);
        System.assertEquals(Date.today().addDays(1),row.ActivityDate);
        System.assertEquals(true,invoke('complete','補充案を確認').get('done'));
        System.assert(((String)invoke('read','').get('note')).contains('補充案を確認'));
        System.assertEquals(true,invoke('create','納品前不足').get('done'));
        System.assertEquals(1,[SELECT COUNT() FROM Task WHERE Subject LIKE '[RT-UAT] %']);
    }
    @isTest static void rejectInvalid() {
        Integer rejected=0;
        try{invoke('complete','補充案を確認');}catch(RetailTrendTasks.ReviewException e){rejected++;}
        try{invoke('create','滞留候補');}catch(RetailTrendTasks.ReviewException e){rejected++;}
        try{RetailTrendTasks.review('other','ホットコーヒー','create','要補充',120,2,0,48);}
        catch(RetailTrendTasks.ReviewException e){rejected++;}
        try{RetailTrendTasks.review('梅田','ホットコーヒー','create','要補充',120,-1,0,48);}
        catch(RetailTrendTasks.ReviewException e){rejected++;}
        System.assertEquals(4,rejected);
    }
}
